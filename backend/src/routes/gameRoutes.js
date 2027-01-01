import { Router } from "express";
import {
  deleteGameRoomController,
  getAdminGameRooms,
  getGameCells,
  getGameMembers,
  getGameRooms,
  getPrayerPartner,
  joinGameRoomByCode,
  joinGameRoomController,
  patchGameRoomController,
  postAdminGameRoom,
  postGameRoom,
  postGameRoomScore,
} from "../controllers/gameController.js";
import { authenticate } from "../middleware/authenticate.js";

const gameRoutes = Router();

gameRoutes.use(authenticate);
gameRoutes.get("/members", getGameMembers);
gameRoutes.get("/cells", getGameCells);
gameRoutes.get("/rooms", getGameRooms);
gameRoutes.post("/rooms", postGameRoom);
gameRoutes.post("/rooms/join", joinGameRoomByCode);
gameRoutes.post("/rooms/:roomId/join", joinGameRoomController);
gameRoutes.post("/rooms/:roomId/score", postGameRoomScore);
gameRoutes.patch("/rooms/:roomId", patchGameRoomController);
gameRoutes.delete("/rooms/:roomId", deleteGameRoomController);
gameRoutes.get("/admin/rooms", getAdminGameRooms);
gameRoutes.post("/admin/rooms", postAdminGameRoom);
gameRoutes.patch("/admin/rooms/:roomId", patchGameRoomController);
gameRoutes.delete("/admin/rooms/:roomId", deleteGameRoomController);
gameRoutes.get("/prayer-partner", getPrayerPartner);

export default gameRoutes;
