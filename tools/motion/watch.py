"""python3 tools/motion/watch.py <video> <out.npz> [--from 2.0 --to 6.5] [--slow 4]
   Finds the person in a video and writes how they move as plain joints for bake.py. `--slow 4` for footage a phone plays four times slower than life.
   Needs: pip install mediapipe opencv-python-headless numpy, and the model file pose_landmarker_heavy.task beside this script or in $POSE_MODEL
   (https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task, Apache 2.0).
   Only film you shot yourself or have written permission for. The film stays on your computer: nothing is sent anywhere, and only the joints are kept."""
import argparse, os, sys
import cv2, numpy as np, mediapipe as mp
a = argparse.ArgumentParser(); a.add_argument('video'); a.add_argument('out'); a.add_argument('--from', dest='a', type=float, default=0); a.add_argument('--to', dest='b', type=float, default=1e9); a.add_argument('--slow', type=float, default=1); o = a.parse_args()
model = os.environ.get('POSE_MODEL') or os.path.dirname(os.path.abspath(__file__)) + '/pose_landmarker_heavy.task'
V = mp.tasks.vision; eye = V.PoseLandmarker.create_from_options(V.PoseLandmarkerOptions(base_options=mp.tasks.BaseOptions(model_asset_path=model), running_mode=V.RunningMode.VIDEO))
PICK = [23, 24, 11, 12, 13, 14, 15, 16, 25, 26, 27, 28]; film = cv2.VideoCapture(o.video); fps = film.get(cv2.CAP_PROP_FPS); J, sure, i = [], [], -1
while True:
    ok, pic = film.read(); i += 1
    if not ok or i / fps > o.b: break
    if i / fps < o.a: continue
    r = eye.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(pic, cv2.COLOR_BGR2RGB)), int(i / fps * 1000))
    if not r.pose_world_landmarks: J.append(np.full((13, 3), np.nan)); sure.append(0); continue
    w = r.pose_world_landmarks[0]; p = np.array([[w[k].x, -w[k].y, -w[k].z] for k in PICK]); head = np.mean([[w[k].x, -w[k].y, -w[k].z] for k in (7, 8)], 0)
    J.append(np.vstack([p, head])); sure.append(np.mean([w[k].visibility for k in PICK]))
J, sure = np.array(J), np.array(sure); good = sure > .5
if good.sum() < 8: sys.exit('Could not find one person clearly enough. Film closer, side on, with nobody else in the picture.')
t = np.arange(len(J)); J = np.stack([np.interp(t, t[good], J[good, a, b]) for a in range(13) for b in range(3)], 1).reshape(-1, 13, 3) # short gaps are filled in, long ones are reported
length = lambda a, b: np.median(np.linalg.norm(J[good][:, a] - J[good][:, b], axis=1)); tall = (length(0, 8) + length(8, 10) + length(1, 9) + length(9, 11)) / 2 / .49 # thigh and shin are 49% of a body
np.savez_compressed(o.out, J=J / tall, fps=fps * o.slow, sure=sure); print(f'{len(J)} frames at {fps * o.slow:.0f} a second, person clearly seen in {100 * good.mean():.0f}%')
