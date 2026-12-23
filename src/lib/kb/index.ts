import active from "../../../knowledge";
import { knowledgeBaseSchema } from "./schema";
import { buildSources, summarizeSources } from "./sources";

/** Validated once at module load: a broken knowledge base fails the build, not a customer chat. */
export const kb = knowledgeBaseSchema.parse(active);
export const sources = buildSources(kb);
export const sourceSummaries = summarizeSources(sources);
