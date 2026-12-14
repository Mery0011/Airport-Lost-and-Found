"""HTTP handlers for the shared found-item inventory."""
import hmac
import json
import os
import re
from datetime import datetime, timezone
from uuid import uuid4

ITEMS = ("AirPods case", "Backpack", "Wallet", "Phone", "Laptop", "Tablet", "Bottle",
         "Jacket", "Scarf", "Glasses", "Umbrella", "Keys", "Suitcase", "Watch", "Toy")


def configure(server):
    uri = os.environ.get("MONGODB_URI")
    server.staff_key = os.environ.get("LOST_FOUND_STAFF_KEY", "")
    server.reports = None
    server.records = None
    if uri:
        from pymongo import MongoClient
        server.mongo = MongoClient(uri, serverSelectionTimeoutMS=5000)
        server.reports = server.mongo["airport_lost_found"]["lost_reports"]
        server.records = server.mongo["airport_lost_found"]["found_items"]


class FoundItems:
    def json_response(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def found_items(self, params):
        query = params.get("q", [""])[0].strip()
        if not 1 <= len(query) <= 500:
            return self.json_response(400, {"error": "Enter an item description."})
        if self.server.records is None:
            return self.json_response(503, {"error": "The shared database is unavailable."})
        kinds = params.get("item", [])
        # The web form supplies normalized types, including English aliases.
        if kinds:
            criteria = {"item": {"$in": [k for k in kinds if k in ITEMS]}}
        else:
            pattern = {"$regex": re.escape(query), "$options": "i"}
            criteria = {"$or": [{field: pattern} for field in ("item", "note", "place")]}
        try:
            records = list(self.server.records.find(criteria, {"_id": 0, "id": 1, "item": 1, "place": 1, "note": 1}))
        except Exception:
            return self.json_response(503, {"error": "The shared database is unavailable."})
        self.json_response(200, {"records": records})

    def save_found_item(self):
        key = self.server.staff_key
        if not key or self.server.records is None:
            return self.json_response(503, {"error": "Shared staff recording is unavailable."})
        expected = ("Bearer " + key).encode()
        if not hmac.compare_digest(self.headers.get("Authorization", "").encode(), expected):
            return self.json_response(401, {"error": "Enter the correct staff access key."})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                raise ValueError()
            payload = json.loads(self.rfile.read(size))
            record = {k: payload[k].strip() for k in ("item", "place", "note")}
            if record["item"] not in ITEMS or not 1 <= len(record["place"]) <= 80 or not 1 <= len(record["note"]) <= 400:
                raise ValueError()
        except (ValueError, KeyError, AttributeError, TypeError):
            return self.json_response(400, {"error": "Check the item type, location and description."})
        record["id"] = "LF-" + uuid4().hex
        try:
            self.server.records.insert_one({"_id": record["id"], **record})
        except Exception:
            return self.json_response(503, {"error": "Could not confirm that the record was saved."})
        self.json_response(201, record)

    def submit_report(self):
        if self.server.reports is None:
            return self.json_response(503, {"error": "Online reporting is currently unavailable."})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 8192:
                raise ValueError()
            data = json.loads(self.rfile.read(size))
            report = {key: data[key].strip() for key in ("description", "phone", "email")}
            report["lastSeen"] = data.get("lastSeen", "").strip()
            if not 1 <= len(report["description"]) <= 500 or len(report["lastSeen"]) > 100:
                raise ValueError()
            phone = report["phone"]
            if not re.fullmatch(r"[+0-9(). -]{7,32}", phone) or not 7 <= sum(c.isdigit() for c in phone) <= 15:
                return self.json_response(400, {"error": "Enter a phone number with 7 to 15 digits."})
            if len(report["email"]) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s]+", report["email"]):
                return self.json_response(400, {"error": "Enter a valid email address."})
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.json_response(400, {"error": "Check your description and contact details."})
        reference = "LR-" + uuid4().hex
        report.update(_id=reference, createdAt=datetime.now(timezone.utc), status="New")
        try:
            self.server.reports.insert_one(report)
        except Exception:
            return self.json_response(503, {"error": "We could not confirm your submission. Please contact the desk."})
        self.json_response(201, {"reference": reference})
