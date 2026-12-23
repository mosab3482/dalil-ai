/**
 * The knowledge base the assistant answers from. To deploy Dalil for another
 * company, add its JSON file next to this one and change the import below.
 * The file is validated against `src/lib/kb/schema.ts` at startup and in CI.
 */
import active from "./nilora.json";

export default active;
