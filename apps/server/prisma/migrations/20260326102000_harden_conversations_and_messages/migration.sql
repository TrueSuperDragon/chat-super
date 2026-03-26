ALTER TABLE "Conversation" ADD COLUMN "directKey" TEXT;

CREATE UNIQUE INDEX "Conversation_directKey_key" ON "Conversation"("directKey");

WITH "duplicate_conversations" AS (
  SELECT "conversationId"
  FROM "Message"
  GROUP BY "conversationId", "sequence"
  HAVING COUNT(*) > 1
),
"ranked_messages" AS (
  SELECT
    m."id",
    ROW_NUMBER() OVER (
      PARTITION BY m."conversationId"
      ORDER BY m."sequence" ASC, m."createdAt" ASC, m."id" ASC
    ) AS "nextSequence"
  FROM "Message" m
  INNER JOIN "duplicate_conversations" d
    ON d."conversationId" = m."conversationId"
)
UPDATE "Message" AS m
SET "sequence" = r."nextSequence"
FROM "ranked_messages" AS r
WHERE m."id" = r."id"
  AND m."sequence" <> r."nextSequence";

WITH "message_sequence_stats" AS (
  SELECT "conversationId", MAX("sequence") AS "maxSequence"
  FROM "Message"
  GROUP BY "conversationId"
)
UPDATE "Conversation" AS c
SET "sequence" = COALESCE(s."maxSequence", 0)
FROM "message_sequence_stats" AS s
WHERE c."id" = s."conversationId";

CREATE UNIQUE INDEX "Message_conversationId_sequence_key" ON "Message"("conversationId", "sequence");
