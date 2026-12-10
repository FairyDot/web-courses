-- Отчёт нейросети по последней проверке курса
ALTER TABLE "Courses" ADD COLUMN "aiReport" JSONB,
ADD COLUMN "aiReviewedAt" TIMESTAMP(3);
