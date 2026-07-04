const item = $input.first().json;

return item.pairs_for_db.map(p => ({ json: p }));
