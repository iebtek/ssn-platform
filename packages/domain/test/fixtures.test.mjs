import { it } from "vitest";
import { registerFixtures } from "./fixture-cases.mjs";

registerFixtures(it, it.skip);
