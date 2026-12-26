interface Size {
  width: number;
  height: number;
}

/** The width a photo is shown at when it is as large as the room allows. */
export function fittedWidth(photo: Size, room: Size): number {
  return Math.min(room.width, (photo.width / photo.height) * room.height);
}
