-- Convert agent column from enum to text
ALTER TABLE "ai_agent_runs" ALTER COLUMN "agent" TYPE TEXT;

-- Drop the now-unused enum
DROP TYPE "AiAgentType";
