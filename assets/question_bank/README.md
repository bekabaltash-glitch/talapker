# Generated question bank

Run `dart run scripts/seed_questions/generate.dart` to create 16 validated JSON seed files (3,640 original, specification-tagged drafts in total) and three complete 120-question exam fixtures. The bank covers all mandatory subjects and every profile subject currently exposed by the application. Generated questions use `needs_review`; only content promoted to `approved` may be served from Firebase in production.

The bundled bank powers the offline product demo and is not an official question archive. No item is represented as a past, future, leaked, or confidential UNT question. Before production activation, a subject expert must review and promote each item to `approved`.
