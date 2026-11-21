import type { TrackInput } from "./track.types.js";
import type { TrackRepository} from "./track.repository.js";
import { type TrackRow } from "./track.repository.js";

export class TrackService {
  constructor(private readonly trackRepository: TrackRepository) {}

  async ensureTrack(input: TrackInput): Promise<TrackRow> {
    return this.trackRepository.upsertBySpotifyId(input);
  }
}
