import base64
import io
import os
import tempfile
from flask import Flask, jsonify, request
import traceback

try:
    import win32com.client as win32_client  # type: ignore
except Exception as exc:  # pragma: no cover
    win32_client = None
try:
    import pythoncom  # type: ignore
except Exception:
    pythoncom = None

app = Flask(__name__)


@app.after_request
def add_cors_headers(resp):  # simple CORS for local dev
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Methods'] = 'GET,POST,OPTIONS'
    resp.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    return resp

@app.route('/scanners', methods=['OPTIONS'])
def scanners_preflight():
    return ('', 204)

@app.route('/scan', methods=['OPTIONS'])
def scan_preflight():
    return ('', 204)


def list_wia_scanners():
    if win32_client is None or pythoncom is None:
        return []
    pythoncom.CoInitialize()
    try:
        dm = win32_client.Dispatch("WIA.DeviceManager")
        scanners = []
        for info in dm.DeviceInfos:
            if getattr(info, "Type", 0) == 1:
                props = {p.Name: p.Value for p in info.Properties}
                scanners.append({
                    "id": getattr(info, "DeviceID", ""),
                    "name": f"{props.get('Manufacturer','')} {props.get('Name','')}".strip()
                })
        return scanners
    finally:
        try:
            pythoncom.CoUninitialize()
        except Exception:
            pass


def wia_scan(device_id: str, resolution: int, color_mode: str):
    if win32_client is None or pythoncom is None:
        raise RuntimeError("pywin32 is not available")
    pythoncom.CoInitialize()
    try:
        dm = win32_client.Dispatch("WIA.DeviceManager")
        target = None
        for info in dm.DeviceInfos:
            if getattr(info, "DeviceID", None) == device_id:
                target = info
                break
        if target is None:
            raise RuntimeError("Scanner not found")

        device = target.Connect()
        # Obtain the first item if available; otherwise fall back to WIA common dialog
        try:
            item = device.Items.Item(1)
        except Exception:
            item = None

        if item is not None:
            # Try to set resolution; ignore if property not supported
            try:
                item.Properties.Item(6147).Value = int(resolution)  # Horizontal Resolution
                item.Properties.Item(6148).Value = int(resolution)  # Vertical Resolution
            except Exception:
                try:
                    item.Properties.Item('Horizontal Resolution').Value = int(resolution)
                    item.Properties.Item('Vertical Resolution').Value = int(resolution)
                except Exception:
                    pass

            # Try to set color intent; ignore if not supported
            try:
                color_value = 1 if color_mode == 'color' else (2 if color_mode == 'grayscale' else 4)
                item.Properties.Item(6146).Value = color_value
            except Exception:
                pass

            png_format = "{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}"
            image = item.Transfer(png_format)
        else:
            # Fall back to showing the native WIA scan dialog
            cd = win32_client.Dispatch('WIA.CommonDialog')
            image = cd.ShowAcquireImage(1, 0, 0, 0, True, True, False)

        tmp_dir = tempfile.gettempdir()
        filename = f"scan_{os.getpid()}_{next(tempfile._get_candidate_names())}.png"  # noqa: SLF001
        path = os.path.join(tmp_dir, filename)
        image.SaveFile(path)

        with open(path, "rb") as f:
            data = f.read()
        b64 = base64.b64encode(data).decode("ascii")
        return filename, b64
    finally:
        try:
            pythoncom.CoUninitialize()
        except Exception:
            pass


@app.get("/scanners")
def scanners():
    try:
        return jsonify({"success": True, "scanners": list_wia_scanners()})
    except Exception as e:  # pragma: no cover
        return jsonify({"success": False, "error": str(e), "traceback": traceback.format_exc()}), 500


@app.post("/scan")
def scan():
    try:
        payload = request.get_json(force=True) or {}
        device_id = payload.get("deviceId")
        resolution = int(payload.get("resolution") or 300)
        color_mode = (payload.get("colorMode") or "color").lower()
        if not device_id:
            return jsonify({"success": False, "error": "deviceId required"}), 400
        filename, b64 = wia_scan(device_id, resolution, color_mode)
        return jsonify({"success": True, "filename": filename, "base64": b64, "mime": "image/png"})
    except Exception as e:  # pragma: no cover
        return jsonify({"success": False, "error": str(e), "traceback": traceback.format_exc()}), 500


if __name__ == "__main__":  # pragma: no cover
    app.run(host="127.0.0.1", port=9880)


