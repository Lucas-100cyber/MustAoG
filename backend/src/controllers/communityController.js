import { getCommunityOverview as readCommunityOverview } from "../models/communityRepository.js";

export async function getCommunityOverview(_request, response) {
  const overview = await readCommunityOverview();
  return response.status(200).json({ data: overview });
}
