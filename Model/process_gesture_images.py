import os
import cv2
import numpy as np
from pathlib import Path

# Base directory where your original gesture folders are
base_dir = "C:\\Users\\Ayanda Michelle\\Desktop\\SignLanguageModel\\Model\\sign_language_dataset"

# Output directory for processed images
output_dir = os.path.join(base_dir, "processed_gestures")
Path(output_dir).mkdir(parents=True, exist_ok=True)

# Desired image size
IMG_WIDTH = 224
IMG_HEIGHT = 224

# Desired total images per class
DESIRED_IMAGES = 150

# Augmentation function
def augment_image(image):
    # Flip horizontally with 50% probability
    if np.random.rand() > 0.5:
        image = cv2.flip(image, 1)
    
    # Random brightness
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    factor = np.random.uniform(0.7, 1.3)
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] * factor, 0, 255)
    image = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    
    # Random rotation
    angle = np.random.uniform(-15, 15)
    M = cv2.getRotationMatrix2D((IMG_WIDTH/2, IMG_HEIGHT/2), angle, 1)
    image = cv2.warpAffine(image, M, (IMG_WIDTH, IMG_HEIGHT))
    
    return image

# Process each gesture folder
for gesture_folder in os.listdir(base_dir):
    gesture_path = os.path.join(base_dir, gesture_folder)
    if not os.path.isdir(gesture_path):
        continue

    processed_gesture_path = os.path.join(output_dir, gesture_folder)
    Path(processed_gesture_path).mkdir(parents=True, exist_ok=True)

    print(f"Processing folder: {gesture_folder}")

    # List all image files
    images = [f for f in os.listdir(gesture_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
    images.sort()

    if len(images) == 0:
        print(f"  No images found in {gesture_folder}, skipping...")
        continue

    # Calculate how many augmentations per original to reach DESIRED_IMAGES
    num_originals = len(images)
    augmentations_per_image = max((DESIRED_IMAGES - num_originals) // num_originals, 0)

    start_idx = 0

    for img_name in images:
        img_path = os.path.join(gesture_path, img_name)
        img = cv2.imread(img_path)
        if img is None:
            print(f"  Failed to read {img_path}")
            continue

        img_resized = cv2.resize(img, (IMG_WIDTH, IMG_HEIGHT))
        img_normalized = img_resized / 255.0

        # Save original
        save_path = os.path.join(processed_gesture_path, f"{start_idx}.png")
        cv2.imwrite(save_path, (img_normalized * 255).astype(np.uint8))
        start_idx += 1

        # Generate augmentations
        for _ in range(augmentations_per_image):
            img_aug = augment_image(img_resized)
            img_aug_norm = img_aug / 255.0
            save_aug_path = os.path.join(processed_gesture_path, f"{start_idx}.png")
            cv2.imwrite(save_aug_path, (img_aug_norm * 255).astype(np.uint8))
            start_idx += 1

    # If we still have less than DESIRED_IMAGES due to rounding, duplicate random images
    while len(os.listdir(processed_gesture_path)) < DESIRED_IMAGES:
        img_name = np.random.choice(images)
        img_path = os.path.join(gesture_path, img_name)
        img = cv2.imread(img_path)
        img_resized = cv2.resize(img, (IMG_WIDTH, IMG_HEIGHT))
        img_aug = augment_image(img_resized)
        save_aug_path = os.path.join(processed_gesture_path, f"{start_idx}.png")
        cv2.imwrite(save_aug_path, img_aug)
        start_idx += 1

    print(f"  Completed {gesture_folder}, total images: {len(os.listdir(processed_gesture_path))}")

print("All images processed and saved to 'processed_gestures' folder!")
