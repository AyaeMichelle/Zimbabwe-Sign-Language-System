import os
import cv2
import time
import uuid

# Path to save images
IMAGE_PATH = 'Collected_images'

# All labels: letters, digits, and words
labels = [
    # Letters
    'A','B','C','D','E','F','G','H','I','K','L','M','N','O','P','Q','R','T','V','W','Y','Z',
    # Digits
    '0','1','2','3','4','5','6','7','8','9','10',
    # Words
    'HELLO','PLEASE','HELP','FATHER','BROTHER','SISTER','FRIENDS','ME','START','STOP','YES','NO','STAND','NAME','THANK YOU','I LOVE YOU',
]

# Number of images to capture per label
number_of_images = 20

cap = cv2.VideoCapture(1)

for label in labels:
    img_path = os.path.join(IMAGE_PATH, label)
    os.makedirs(img_path, exist_ok=True)  # create folder if not exists
    print(f"Collecting images for '{label}' in 5 seconds...")
    time.sleep(5)  # time to prepare

    img_count = 0
    while img_count < number_of_images:
        ret, frame = cap.read()
        if not ret:
            print("Failed to grab frame")
            continue

        # Region of interest
        x1, y1, x2, y2 = 0, 40, 300, 400
        roi = frame[y1:y2, x1:x2]
        cv2.rectangle(frame, (x1, y1), (x2, y2), (255, 255, 255), 2)

        # Saving image with unique name
        imagename = os.path.join(img_path, f"{label}_{str(uuid.uuid1())}.jpg")
        cv2.imwrite(imagename, roi)
        img_count += 1

        # Show the frame
        cv2.imshow('frame', frame)
        cv2.imshow('ROI', roi)

        # Small delay for user to adjust hand position
        time.sleep(1)

        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):  # Quit the program
            print("Exiting...")
            cap.release()
            cv2.destroyAllWindows()
            exit()
        elif key == ord('n'):  # Skip to next label
            print(f"Skipping '{label}'")
            break

cap.release()
cv2.destroyAllWindows()
