## সমস্যা
নতুন নোট যোগ করতে গেলে error: `duplicate key value violates unique constraint "product_internal_notes_product_id_unique"`। আগের migration-এ constraint drop হয়নি, তাই এক product-এ দুটো note insert করতে পারছে না।

## সমাধান
একটিমাত্র DB migration:

```sql
ALTER TABLE public.product_internal_notes
  DROP CONSTRAINT IF EXISTS product_internal_notes_product_id_unique;

DROP INDEX IF EXISTS public.product_internal_notes_product_id_unique;
DROP INDEX IF EXISTS public.product_internal_notes_product_id_key;
```

কোনো কোড পরিবর্তন দরকার নেই — `NotesManager.tsx` ইতিমধ্যে multi-note flow-এ আছে; শুধু constraint সরালেই কাজ করবে।
