import json

import pytest

from app import create_app


@pytest.fixture
def client():
    return create_app().test_client()


@pytest.mark.parametrize(
    "payload",
    [
        pytest.param(False, id="false"),
        pytest.param(0, id="zero"),
        pytest.param(0.0, id="float-zero"),
        pytest.param("", id="empty-string"),
        pytest.param([], id="empty-array"),
        pytest.param(None, id="null"),
        pytest.param({}, id="empty-object"),
        pytest.param(True, id="true"),
        pytest.param(42, id="integer"),
        pytest.param(1.5, id="float"),
        pytest.param("hello", id="string"),
        pytest.param([False, 0, "", None], id="array"),
        pytest.param({"items": [False, 0, "", [], None]}, id="nested-object"),
    ],
)
def test_echo_preserves_json_value_and_type(client, payload):
    # Raw JSON also sends a body for null; json=None would omit the body.
    response = client.post(
        "/api/echo", data=json.dumps(payload), content_type="application/json"
    )

    assert response.status_code == 200
    assert response.is_json
    assert response.get_json() == {"received": payload}
    # Python considers False == 0, even inside containers; compare JSON types too.
    assert json.dumps(response.get_json()["received"], sort_keys=True) == json.dumps(
        payload, sort_keys=True
    )
    assert response.headers["X-Request-Id"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"


@pytest.mark.parametrize("body", ["", " ", "{", '{"broken":}', "null trailing"])
def test_echo_rejects_malformed_or_empty_json(client, body):
    response = client.post("/api/echo", data=body, content_type="application/json")

    assert response.status_code == 400
    assert response.get_json() == {"error": "Request body must contain valid JSON."}
    assert response.headers["X-Request-Id"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"


@pytest.mark.parametrize("content_type", [None, "text/plain", "application/x-www-form-urlencoded"])
def test_echo_requires_json_content_type(client, content_type):
    response = client.post("/api/echo", data="false", content_type=content_type)

    assert response.status_code == 415
    assert response.get_json() == {"error": "Content-Type must be a JSON media type."}
    assert response.headers["X-Request-Id"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"


@pytest.mark.parametrize(
    "content_type", ["application/json; charset=utf-8", "application/vnd.demo+json"]
)
def test_echo_accepts_json_media_types(client, content_type):
    response = client.post("/api/echo", data="false", content_type=content_type)

    assert response.status_code == 200
    assert response.get_json()["received"] is False


def test_echo_keeps_rate_limit(client):
    for _ in range(30):
        assert client.post("/api/echo", json={}).status_code == 200

    response = client.post("/api/echo", json={})
    assert response.status_code == 429
    assert response.headers["X-Request-Id"]


def test_echo_keeps_request_size_limit(client):
    client.application.config["MAX_CONTENT_LENGTH"] = 32

    response = client.post("/api/echo", json={"message": "x" * 32})

    assert response.status_code == 413
    assert response.headers["X-Request-Id"]
    assert response.headers["X-Content-Type-Options"] == "nosniff"
