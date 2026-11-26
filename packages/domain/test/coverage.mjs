import { test } from "node:test";
import { registerFixtures } from "./fixture-cases.mjs";

registerFixtures(test, test.skip);
