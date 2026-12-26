CREATE TABLE "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "position" INTEGER NOT NULL
);
CREATE TABLE "Service" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "categoryId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "shortName" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "image" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "Service_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "Appointment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL,
  "requestHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "directionId" TEXT NOT NULL,
  "preferredDate" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL DEFAULT '',
  "consent" INTEGER NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "Doctor" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT NOT NULL,
  "specialty" TEXT NOT NULL,
  "experience" INTEGER NOT NULL,
  "note" TEXT NOT NULL,
  "position" INTEGER NOT NULL
);
CREATE TABLE "Admin" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "username" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "AdminSession" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "tokenHash" TEXT NOT NULL,
  "adminId" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminSession_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Service_categoryId_position_key" ON "Service"("categoryId", "position");
CREATE INDEX "Service_categoryId_position_idx" ON "Service"("categoryId", "position");
CREATE UNIQUE INDEX "Appointment_requestId_key" ON "Appointment"("requestId");
CREATE INDEX "Appointment_createdAt_idx" ON "Appointment"("createdAt");
CREATE UNIQUE INDEX "Admin_username_key" ON "Admin"("username");
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");
INSERT INTO "Doctor" ("id", "firstName", "lastName", "specialty", "experience", "note", "position") VALUES
('sokolova', 'Анна', 'Соколова', 'Стоматолог-терапевт', 12, 'Лечение зубов и эстетическая реставрация', 0),
('belov', 'Максим', 'Белов', 'Хирург-имплантолог', 15, 'Имплантация и хирургическая стоматология', 1),
('morozova', 'Елена', 'Морозова', 'Стоматолог-ортодонт', 9, 'Коррекция прикуса, брекеты и элайнеры', 2),
('volkov', 'Дмитрий', 'Волков', 'Стоматолог-ортопед', 11, 'Коронки, виниры и протезирование', 3);
