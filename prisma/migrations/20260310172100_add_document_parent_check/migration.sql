ALTER TABLE "Document"
ADD CONSTRAINT "document_parent_check"
CHECK (
  ("itemId" IS NOT NULL AND "categoryId" IS NULL)
  OR
  ("itemId" IS NULL AND "categoryId" IS NOT NULL)
);
