"""Exercise the local Functions host with test-only JWTs and fake feature values."""
import base64, hashlib, hmac, json, time, urllib.error, urllib.request

def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def token(subject, issuer="local.test", expired=False):
    key = hashlib.sha256(b"subscrio-functions-local-test-only").digest()
    header = b64(json.dumps({"alg":"HS256","typ":"JWT"}, separators=(",",":")).encode())
    payload = b64(json.dumps({"sub":subject,"iss":issuer,"aud":"functions-test",
        "exp":int(time.time()) + (-60 if expired else 600)}, separators=(",",":")).encode())
    body = header + "." + payload
    return body + "." + b64(hmac.new(key, body.encode(), hashlib.sha256).digest())

def check(path, bearer, expected):
    headers = {"Authorization":"Bearer " + bearer} if bearer else {}
    req = urllib.request.Request("http://127.0.0.1:18976/api/" + path, method="POST", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as response: status = response.status
    except urllib.error.HTTPError as error: status = error.code
    if status != expected: raise AssertionError(f"{path}: expected {expected}, got {status}")
    print(path, status)

check("reports/export", None, 401)
check("reports/export", token("pro", issuer="wrong"), 401)
check("reports/export", token("pro", expired=True), 401)
check("reports/export", token("basic"), 403)
check("reports/export", token("pro"), 202)
check("reports/batch?count=3", token("pro"), 202)
check("reports/batch?count=4", token("pro"), 409)
check("reports/batch?count=4", token("override"), 202)
check("reports/batch?count=0", token("pro"), 400)

