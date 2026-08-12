import cv2
import os
import time
import collections
import threading
from typing import Optional, List

class VideoClipRecorder:
    """
    Circular Video Buffer & Event Recorder.
    Maintains a rolling 10-second pre-event frame buffer and captures 10-second post-event video clips.
    """
    def __init__(self, buffer_sec: int = 10, fps: int = 15):
        self.buffer_sec = buffer_sec
        self.fps = fps
        self.max_buffer_size = buffer_sec * fps
        
        # Frame buffer: stores (timestamp, frame_bgr)
        self.frame_buffer = collections.deque(maxlen=self.max_buffer_size)
        self.lock = threading.Lock()
        
        # Directory for clip storage
        self.clips_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "clips"))
        os.makedirs(self.clips_dir, exist_ok=True)

    def push_frame(self, frame):
        """Add latest frame to circular buffer."""
        if frame is None:
            return
        with self.lock:
            self.frame_buffer.append((time.time(), frame.copy()))

    def save_event_clip(self, event_id: str, post_event_sec: int = 10) -> str:
        """
        Saves a video clip containing 10s pre-event buffer + 10s post-event buffer.
        Returns the relative file path of the saved MP4 video.
        """
        filename = f"clip_{event_id}_{int(time.time())}.mp4"
        filepath = os.path.join(self.clips_dir, filename)
        
        # Take snapshot of pre-event frames
        with self.lock:
            pre_frames = [item[1] for item in list(self.frame_buffer)]
            
        if not pre_frames:
            return ""

        h, w = pre_frames[0].shape[:2]
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(filepath, fourcc, float(self.fps), (w, h))

        # Write pre-event frames
        for f in pre_frames:
            out.write(f)

        # Record post-event frames for post_event_sec
        start_time = time.time()
        while time.time() - start_time < post_event_sec:
            with self.lock:
                if len(self.frame_buffer) > 0:
                    latest_frame = self.frame_buffer[-1][1]
                    out.write(latest_frame)
            time.sleep(1.0 / self.fps)

        out.release()
        print(f"Video clip saved successfully: {filepath}")
        return f"/clips/{filename}"

video_recorder = VideoClipRecorder()
