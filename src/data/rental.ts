import { isRoomPhotoName, roomPhotoDirectory, roomPhotoExists, roomPhotoFolders } from './room-photos';
import { isRecord, isText, isTextList, schoolJsonReader } from './school-media';

interface RoomPhoto {
  file: string;
  alt: string;
  caption?: string;
}

interface HallDetails {
  name: string;
  areaSquareMeters: number;
  description: string[];
  bookingLabel: string;
  photos: RoomPhoto[];
}

function isRoomPhoto(value: unknown): value is RoomPhoto {
  return isRecord(value) && isRoomPhotoName(value.file) && isText(value.alt)
    && (value.caption === undefined || isText(value.caption));
}

function isHallDetails(value: unknown): value is HallDetails {
  return isRecord(value) && isText(value.name) && isText(value.bookingLabel)
    && typeof value.areaSquareMeters === 'number' && Number.isFinite(value.areaSquareMeters) && value.areaSquareMeters > 0
    && isTextList(value.description) && value.description.length > 0
    && Array.isArray(value.photos) && value.photos.every(isRoomPhoto)
    && new Set(value.photos.map(({ file }) => file)).size === value.photos.length;
}

const readRentHalls = schoolJsonReader<{ large: HallDetails; small: HallDetails } | undefined>(
  'rent_halls.json', undefined, (value) => {
    if (isRecord(value) && isHallDetails(value.large) && isHallDetails(value.small)) {
      return { large: value.large, small: value.small };
    }
  },
);

export async function listRentalHalls(photoRoot?: string) {
  const halls = await readRentHalls();
  if (!halls) return undefined;

  return Promise.all(roomPhotoFolders.map(async (folder) => {
    const hall = halls[folder];
    const directory = roomPhotoDirectory(folder, photoRoot);
    const present = await Promise.all(hall.photos.map(({ file }) => roomPhotoExists(directory, file)));
    return { ...hall, folder, photos: hall.photos.filter((_, index) => present[index]) };
  }));
}

export type RentalHalls = Awaited<ReturnType<typeof listRentalHalls>>;
