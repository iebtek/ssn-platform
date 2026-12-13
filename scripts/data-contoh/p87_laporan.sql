SELECT to_jsonb(e) - ARRAY['keadaan','tertaut','pemicu','rujukan'] || to_jsonb(h)
FROM p87_keamanan e CROSS JOIN p87_hasil h;
