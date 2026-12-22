import ExifReader from "exifreader";

export interface Exif {
  taken_at: string | null;
  camera: string | null;
  lens: string | null;
  aperture: string | null;
  shutter: string | null;
  iso: number | null;
  focal_length: string | null;
}

type Tags = Record<string, { value: unknown; description: string } | undefined>;

const text = (tags: Tags, name: string) =>
  tags[name]?.description.trim() || null;

function rational(tags: Tags, name: string): number | null {
  const value = tags[name]?.value;
  if (!Array.isArray(value)) return null;
  const [n, d] = value as number[];
  return d ? n / d : null;
}

// "2026:11:01 15:57:12" + "+07:00" -> "2026-11-01T15:57:12+07:00"
function takenAt(tags: Tags): string | null {
  const match = text(tags, "DateTimeOriginal")?.match(
    /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/,
  );
  if (!match) return null;
  return `${match[1]}-${match[2]}-${match[3]}T${match[4]}${text(tags, "OffsetTimeOriginal") ?? ""}`;
}

// "NIKON CORPORATION" + "NIKON Z f" -> "Nikon Z f"
function camera(tags: Tags): string | null {
  const model = text(tags, "Model");
  if (!model) return null;
  const maker = text(tags, "Make")?.split(/[\s,]/)[0] ?? "";
  const rest = model.toLowerCase().startsWith(maker.toLowerCase())
    ? model.slice(maker.length).trim()
    : model;
  const name =
    maker === maker.toUpperCase()
      ? maker[0] + maker.slice(1).toLowerCase()
      : maker;
  return maker ? `${name} ${rest}` : model;
}

function shutter(seconds: number | null): string | null {
  if (!seconds) return null;
  return seconds >= 1
    ? `${+seconds.toFixed(1)} s`
    : `1/${Math.round(1 / seconds)} s`;
}

const round = (n: number) => +n.toFixed(1);

/** Reads the camera EXIF of a JPEG from its leading bytes; absent values are null. */
export function readExif(bytes: Uint8Array | ArrayBuffer): Exif {
  let tags: Tags = {};
  try {
    tags = ExifReader.load(
      bytes instanceof Uint8Array ? bytes.slice().buffer : bytes,
    ) as Tags;
  } catch {
    // Not a JPEG, no EXIF, or cut short.
  }
  const aperture = rational(tags, "FNumber");
  const focal = rational(tags, "FocalLength");
  const iso = tags.ISOSpeedRatings?.value;
  return {
    taken_at: takenAt(tags),
    camera: camera(tags),
    lens: text(tags, "LensModel"),
    aperture: aperture ? `f/${round(aperture)}` : null,
    shutter: shutter(rational(tags, "ExposureTime")),
    iso:
      typeof iso === "number"
        ? iso
        : Array.isArray(iso)
          ? (iso[0] ?? null)
          : null,
    focal_length: focal ? `${round(focal)} mm` : null,
  };
}
