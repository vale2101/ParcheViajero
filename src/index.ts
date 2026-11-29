import "dotenv/config"; 
import dotenv from "dotenv";
import Server from "./server.js";
import { mongoConnector } from "./db/connection.js";
import { asegurarIndicesNotificaciones } from "./models/notificacion.model.js";

dotenv.config();

async function main() {
  await mongoConnector.connect();
  await asegurarIndicesNotificaciones();

  const server = new Server();
  server.listen();
}

main();

export default mongoConnector;