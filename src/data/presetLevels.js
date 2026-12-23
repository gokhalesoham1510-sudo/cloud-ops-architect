import { cloudTrack } from './tracks/cloudTrack.js';
import { databaseTrack } from './tracks/databaseTrack.js';
import { osTrack } from './tracks/osTrack.js';
import { networksTrack } from './tracks/networksTrack.js';

export const presetTracks = [
  cloudTrack,
  databaseTrack,
  osTrack,
  networksTrack,
];

export const presetLevels = presetTracks.flatMap((track) => track.stages);

export const getTrackById = (id, extraTracks = []) =>
  [...presetTracks, ...extraTracks].find((track) => track.id === id) ?? presetTracks[0];

export const getLevelById = (id, extraTracks = []) => {
  const allLevels = [
    ...presetLevels,
    ...extraTracks.flatMap((track) => track.stages || []),
  ];
  return allLevels.find((level) => level.id === id) ?? presetLevels[0];
};

export const getUniqueTopics = (tracks = presetTracks) => [
  ...new Set(tracks.map((track) => track.topic)),
];
