const item = $input.first().json;

return item.checks_for_db.map(c => ({ json: c }));
