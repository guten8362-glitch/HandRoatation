import os
import logging
from .config import settings

logger = logging.getLogger("firebase_helper")
firebase_initialized = False

# Try initializing Firebase Admin SDK
if settings.FIREBASE_CREDENTIALS_PATH and os.path.exists(settings.FIREBASE_CREDENTIALS_PATH):
    try:
        # pyrefly: ignore [missing-import]
        import firebase_admin
        # pyrefly: ignore [missing-import]
        from firebase_admin import credentials, messaging
        cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
        firebase_admin.initialize_app(cred)
        firebase_initialized = True
        logger.info("Firebase Admin SDK initialized successfully.")
    except Exception as e:
        logger.error(f"Error initializing Firebase Admin SDK: {e}")
else:
    logger.info("Firebase credentials path empty or file not found. Push notifications will run in Mock Mode.")

def send_push_notification(title: str, body: str, data: dict = None) -> bool:
    """
    Sends a push notification via Firebase Cloud Messaging.
    If Firebase is not initialized, mock-sends the message and returns True.
    """
    if data is None:
        data = {}
        
    logger.info(f"[FCM Notification] Sending Title: '{title}' | Body: '{body}'")
    
    if not firebase_initialized:
        # Mock mode: successfully simulated
        print(f"MOCK FCM NOTIFICATION SENT: {title} - {body} - Data: {data}")
        return True
        
    try:
        from firebase_admin import messaging
        # Send to a general topic 'patient_safety' or a specific registration token
        message = messaging.Message(
            notification=messaging.Notification(
                title=title,
                body=body
            ),
            data=data,
            topic="patient_safety"
        )
        response = messaging.send(message)
        logger.info(f"Successfully sent Firebase message: {response}")
        return True
    except Exception as e:
        logger.error(f"Failed to send Firebase message: {e}")
        return False
