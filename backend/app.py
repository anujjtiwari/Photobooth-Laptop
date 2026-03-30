from flask import Flask, send_from_directory, Response, request, jsonify, send_file
from flask_cors import CORS
# from picamera2 import Picamera2   --> uncomment to run on raspberry pi with PiCam2
import time
import os
import cv2
import razorpay
from razorpay.errors import SignatureVerificationError
# import cups  --> uncomment to enable printing with CUPS (only works on linux with CUPS installed and configured)
import base64
from PIL import Image, ImageDraw, ImageFont
import io
import sys

app = Flask(__name__, static_folder="build", static_url_path="")
CORS(app)

# ---------------- Config ----------------
RAZORPAY_KEY_ID = "rzp_test_R8Pjr1V054idbz"
RAZORPAY_KEY_SECRET = "mifvbSWk8SLhiOdejqOCRyeZ"
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

CAPTURE_DIR = "captures"
STICKER_DIR = "stickers"
os.makedirs(CAPTURE_DIR, exist_ok=True)

# ---------------- Camera ----------------
# picam2 = Picamera2() # Replacing it to work it on my laptop 
# import cv2


### REMOVE THIS SECTION TO RUN ON RASPBERRY PI with PiCam2 - Using OpenCV to capture webcam feed for testing on laptop ####
camera = cv2.VideoCapture(0)

def gen_frames():
    while True:
        success, frame = camera.read()
        if not success:
            break
        ret, buffer = cv2.imencode(".jpg", frame)
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" +
               buffer.tobytes() + b"\r\n")
        
# @app.route("/api/capture")
# def capture():
#     ret, frame = camera.read()
#     if ret:
#         filename = f"photo.jpg"
#         cv2.imwrite(filename, frame)
#         return {"status": "ok"}
#     return {"status": "error"}

# picam2.configure(picam2.create_preview_configuration(main={"format": "RGB888", "size": (640, 480)}))
# picam2.start()
########  - Removal SECTION END - ########
# def gen_frames():
#     while True:
#         frame = picam2.capture_array()
#         ret, buffer = cv2.imencode(".jpg", frame)
#         yield b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n"

# @app.route("/api/preview")
# def preview():
#     return Response(gen_frames(), mimetype="multipart/x-mixed-replace; boundary=frame")
# ---------------- Camera (OpenCV for Laptop) ----------------
import cv2

camera = cv2.VideoCapture(0)

def gen_frames():
    while True:
        success, frame = camera.read()
        if not success:
            break
        ret, buffer = cv2.imencode(".jpg", frame)
        frame = buffer.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')

@app.route("/api/preview")
def preview():
    return Response(gen_frames(), mimetype="multipart/x-mixed-replace; boundary=frame")

@app.route("/api/capture")
def capture():
    filename = f"photo_{int(time.time())}.jpg"
    path = os.path.join(CAPTURE_DIR, filename)

    success, frame = camera.read()
    if success:
        cv2.imwrite(path, frame)
        return jsonify({"status": "ok", "filename": filename})
    else:
        return jsonify({"status": "error", "message": "camera failed"}), 500

# ---------------- Razorpay ----------------
@app.route("/api/create-order")
def create_order():
    order = razorpay_client.order.create(
        dict(amount=100, currency="INR", receipt=f"rcpt_{int(time.time())}")
    )
    return jsonify(order)

@app.route("/api/verify-payment", methods=["POST"])
def verify_payment():
    data = request.json or {}
    payload = {
        "razorpay_order_id": data.get("razorpay_order_id"),
        "razorpay_payment_id": data.get("razorpay_payment_id"),
        "razorpay_signature": data.get("razorpay_signature"),
    }
    try:
        razorpay_client.utility.verify_payment_signature(payload)
        return jsonify({"status": "ok"})
    except SignatureVerificationError as e:
        return jsonify({"status": "failed", "error": str(e)}), 400
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)}), 500

# ---------------- Capture ----------------
# @app.route("/api/capture")
# def capture():
#     filename = f"photo_{int(time.time())}.jpg"
#     path = os.path.join(CAPTURE_DIR, filename)
#     try:
#         # picam2.capture_file(path) 
#         return jsonify({"status": "ok", "filename": filename})
#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500

@app.route("/captures/<path:filename>")
def serve_capture(filename):
    fp = os.path.join(CAPTURE_DIR, filename)
    if not os.path.exists(fp):
        return jsonify({"status": "error", "message": "not found"}), 404
    return send_file(fp, mimetype="image/jpeg")

# ---------------- Upload filtered image ----------------
@app.route("/api/upload", methods=["POST"])
def upload():
    data = request.json or {}
    data_url = data.get("data")
    if not data_url:
        return jsonify({"status": "error", "message": "no data"}), 400
    try:
        _, encoded = (data_url.split(",", 1) if "," in data_url else ("", data_url))
        decoded = base64.b64decode(encoded)
        img = Image.open(io.BytesIO(decoded)).convert("RGB")
        filename = f"upload_{int(time.time())}.jpg"
        path = os.path.join(CAPTURE_DIR, filename)
        img.save(path, format="JPEG", quality=95)
        return jsonify({"status": "ok", "filename": filename})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ---------------- Collage (native 4x6, PNG stickers anywhere) ----------------
@app.route("/api/collage", methods=["POST"])
def collage():
    data = request.json or {}
    filenames = data.get("filenames", [])
    frame_color = (data.get("frameColor") or "#9fb453").strip()
    placements = data.get("placements", []) or []
    watermark = data.get("watermark", "photobooth")

    if not filenames:
        return jsonify({"status": "error", "message": "no filenames"}), 400

    def parse_hex(h):
        try:
            if h.startswith("#") and len(h) == 7:
                return (int(h[1:3],16), int(h[3:5],16), int(h[5:7],16))
        except:
            pass
        return (159,180,83)

    color_rgb = parse_hex(frame_color)

    try:
        # Build directly at 4x6 portrait, 300 DPI: 1200x1800
        canvas_w, canvas_h = 1200, 1800
        base = Image.new("RGBA", (canvas_w, canvas_h), color_rgb + (255,))
        draw = ImageDraw.Draw(base)

        # Proportional layout
        outer_margin = int(min(canvas_w, canvas_h) * 0.04)  # ~48 px
        frame_pad    = int(canvas_w * 0.03)                 # ~36 px
        gap_between  = int(canvas_h * 0.022)                # ~40 px
        footer_h     = int(canvas_h * 0.06)                 # ~108 px

        content_L = outer_margin + frame_pad
        content_R = canvas_w - outer_margin - frame_pad
        content_T = outer_margin + frame_pad
        content_B = canvas_h - outer_margin - frame_pad - footer_h

        panel_w = content_R - content_L
        content_h = content_B - content_T
        total_gap = 2 * gap_between
        panel_h = (content_h - total_gap) // 3

        # Panel rects
        panels = []
        y = content_T
        for i in range(3):
            t = y + i * (panel_h + gap_between)
            panels.append((content_L, t, content_R, t + panel_h))  # L,T,R,B

        # Paste images (cover) into panels
        for idx, fn in enumerate(filenames[:3]):
            img_path = os.path.join(CAPTURE_DIR, fn)
            if not os.path.exists(img_path):
                return jsonify({"status": "error", "message": f"{fn} missing"}), 400
            pL, pT, pR, pB = panels[idx]
            draw.rectangle([pL, pT, pR, pB], fill=(10,10,10,255))
            img = Image.open(img_path).convert("RGB")
            pw, ph = (pR - pL), (pB - pT)
            iw, ih = img.size
            scale = max(pw / iw, ph / ih)
            rw, rh = int(iw * scale), int(ih * scale)
            img_r = img.resize((rw, rh), Image.LANCZOS)
            left = (rw - pw) // 2
            top = (rh - ph) // 2
            crop = img_r.crop((left, top, left + pw, top + ph))
            base.paste(crop, (pL, pT))

        # Stickers (PNG with alpha), collage-global coordinates
        placements_sorted = sorted(placements, key=lambda s: s.get("zIndex", 1))
        for st in placements_sorted:
            name = st.get("name")
            if not name:
                continue
            spath = os.path.join(STICKER_DIR, name)
            if not os.path.exists(spath):
                continue
            try:
                sticker = Image.open(spath).convert("RGBA")
            except Exception:
                continue

            cx = float(st.get("cx", 0.5))
            cy = float(st.get("cy", 0.5))
            w_rel = float(st.get("w", 0.18))     # width relative to collage width
            rotation = float(st.get("rotation", 0.0))

            target_w = max(8, int(canvas_w * w_rel))
            aspect = sticker.height / max(1, sticker.width)
            target_h = max(8, int(target_w * aspect))
            sticker_r = sticker.resize((target_w, target_h), Image.LANCZOS)
            sticker_rot = sticker_r.rotate(rotation, expand=True, resample=Image.BICUBIC)

            cx_abs = int(cx * canvas_w)
            cy_abs = int(cy * canvas_h)
            px = cx_abs - sticker_rot.width // 2
            py = cy_abs - sticker_rot.height // 2

            base.alpha_composite(sticker_rot, (px, py))

        # Footer text
        try:
            font = ImageFont.truetype("/usr/share/fonts/truetype/bankgothic/BankGothic.ttf", 36)
        except Exception:
            try:
                font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 36)
            except Exception:
                font = ImageFont.load_default()

        if watermark:
            tb = draw.textbbox((0, 0), watermark, font=font)
            tw = tb[2] - tb[0]
            th = tb[3] - tb[1]
            footer_center_y = canvas_h - outer_margin - frame_pad - (footer_h // 2) - (th // 2)
            tx = (canvas_w - tw) // 2
            draw.text((tx, footer_center_y), watermark, font=font, fill=(255,255,255,255))

        # Save 4x6 image directly
        outname = f"collage_{int(time.time())}.jpg"
        outpath = os.path.join(CAPTURE_DIR, outname)
        base.convert("RGB").save(outpath, format="JPEG", quality=95)
        return jsonify({"status": "ok", "filename": outname})
    except Exception as e:
        print("COLLAGE ERROR:", e, file=sys.stderr, flush=True)
        return jsonify({"status": "error", "message": str(e)}), 500

# ---------------- Print (with safe auto-cleanup -LINUX ) ----------------
# @app.route("/api/print", methods=["POST"])
# def print_image():
#     data = request.json or {}
#     filename = data.get("filename")
#     if not filename:
#         return jsonify({"status": "error", "message": "no filename"}), 400

#     path = os.path.join(CAPTURE_DIR, filename)
#     if not os.path.exists(path):
#         files = sorted(os.listdir(CAPTURE_DIR))[-5:]
#         return jsonify({"status": "error", "message": f"file not found: {filename}", "nearby": files}), 404

#     job_resp = None
#     try:
#         conn = cups.Connection()
#         printers = conn.getPrinters()
#         if not printers:
#             return jsonify({"status": "error", "message": "no printers found"}), 500

#         preferred = os.environ.get("CUPS_PRINTER_NAME", "")
#         printer_name = preferred if preferred in printers else list(printers.keys())[0]

#         # Choose a media token (adjust to your PPD via `lpoptions -p <printer> -l`)
#         candidate_media = [
#             "4x6.Borderless",
#             "4x6in.Borderless",
#             "Postcard.Borderless",
#             "4x6in",
#             "4x6",
#             "Postcard",
#         ]
#         media_choice = None
#         for m in candidate_media:
#             media_choice = m
#             break

#         opts = {
#             "fit-to-page": "False",        # image is already 1200x1800
#             "scaling": "100",
#             "orientation-requested": "3",  # portrait
#         }
#         if media_choice:
#             opts["media"] = media_choice

#         job_id = conn.printFile(printer_name, path, filename, opts)
#         job_resp = {"status": "ok", "message": "print started", "job": int(job_id), "printer": printer_name, "opts": opts}
#         return jsonify(job_resp)
#     except cups.IPPError as e:
#         return jsonify({"status": "error", "message": f"IPPError {e}"}), 500
#     except Exception as e:
#         return jsonify({"status": "error", "message": str(e)}), 500
#     finally:
#         # Auto-delete all files in captures except readme.md.
#         # If print submission failed (job_resp is None), keep the requested file.
#         try:
#             for f in os.listdir(CAPTURE_DIR):
#                 if f.lower() == "readme.md":
#                     continue
#                 if job_resp is None and f == filename:
#                     continue
#                 fp = os.path.join(CAPTURE_DIR, f)
#                 if os.path.isfile(fp):
#                     try:
#                         os.remove(fp)
#                     except Exception:
#                         pass
#         except Exception:
#             pass


### - PRINT FUNCTION FOR WINDOWS #### 
# ---------------- Print (Windows) ----------------
import win32api
import win32print

@app.route("/api/print", methods=["POST"])
def print_image():
    data = request.json or {}
    filename = data.get("filename")

    if not filename:
        return jsonify({"status": "error", "message": "no filename"}), 400

    path = os.path.join(CAPTURE_DIR, filename)

    if not os.path.exists(path):
        return jsonify({"status": "error", "message": "file not found"}), 404

    try:
        printer_name = win32print.GetDefaultPrinter()
        win32api.ShellExecute(
            0,
            "print",
            path,
            None,
            ".",
            0
        )
        return jsonify({"status": "ok", "message": "Printing started"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

### PRINT FUNCTION ENDS HERE FOR WINDOWS ##########

# ---------------- Serve frontend ----------------
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve(path):
    if path.startswith("api/") or path.startswith("captures/"):
        return jsonify({"error": "api"}), 404
    fp = os.path.join(app.static_folder or "", path)
    if path != "" and os.path.exists(fp):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
