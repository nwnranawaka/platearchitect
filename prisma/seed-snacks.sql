-- Fruit + short-eat snack recipes (2026-09-22 owner request: snacks must be
-- actual snacks — fruits / short eats, not gotukola sambol salads).
-- Applied to local AND remote D1; appended to prisma/d1-seed.sql for fresh setups.
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit, createdAt)
VALUES
('snack-fruit-bowl', 'Seasonal Fruit Bowl (Papaya · Banana · Mango)', NULL, 'Sri Lanka', 'asian', 'snack', 'vegan', 180, 3, 44, 1, 6, 5,
 '[{"item":"papaya","amount":"150g"},{"item":"banana","amount":"100g"},{"item":"mango","amount":"100g"}]',
 '["Dice fruit into a bowl.","Squeeze lime over the top."]',
 '["fruit","light","cooling","quick"]', '🥭', 'cooling', datetime('now')),
('snack-banana-pb', 'Banana & Peanut Butter Stack', NULL, 'Sri Lanka', 'asian', 'snack', 'vegan', 230, 8, 34, 9, 5, 3,
 '[{"item":"banana","amount":"120g"},{"item":"peanut butter","amount":"20g"}]',
 '["Slice the banana.","Spread peanut butter between slices and stack."]',
 '["fruit","high_protein","quick","kids"]', '🍌', 'any', datetime('now')),
('snack-curd-treacle', 'Buffalo Curd & Kithul Treacle with Banana', NULL, 'Sri Lanka', 'asian', 'snack', 'vegetarian', 260, 11, 42, 7, 2, 3,
 '[{"item":"buffalo curd (meekiri)","amount":"120g"},{"item":"kithul treacle","amount":"15ml"},{"item":"banana","amount":"60g"}]',
 '["Spoon curd into a cup.","Drizzle treacle, top with sliced banana."]',
 '["dairy","fruit","traditional"]', '🍶', 'any', datetime('now')),
('snack-thambili-cashew', 'Thambili (King Coconut) & Roasted Cashews', NULL, 'Sri Lanka', 'asian', 'snack', 'vegan', 210, 5, 26, 11, 2, 2,
 '[{"item":"king coconut water","amount":"300ml"},{"item":"roasted cashews","amount":"25g"}]',
 '["Chill the king coconut water.","Serve with a handful of roasted cashews."]',
 '["fruit","electrolytes","cooling","quick"]', '🥥', 'cooling', datetime('now')),
('snack-papaya-lime', 'Papaya & Lime Refresher Cup', NULL, 'Sri Lanka', 'asian', 'snack', 'vegan', 130, 2, 32, 1, 4, 4,
 '[{"item":"papaya","amount":"250g"},{"item":"lime","amount":"1/2"}]',
 '["Cube the papaya.","Squeeze lime, toss, chill 10 minutes."]',
 '["fruit","light","cooling","quick"]', '🍈', 'cooling', datetime('now')),
('snack-fish-rolls', 'Fish Rolls (2)', NULL, 'Sri Lanka', 'asian', 'snack', 'pescatarian', 330, 18, 34, 14, 2, 20,
 '[{"item":"fish (canned or cooked)","amount":"60g"},{"item":"boiled potato","amount":"80g"},{"item":"flour batter & breadcrumbs","amount":"40g"},{"item":"oil for frying","amount":"20ml"}]',
 '["Mash fish with potato, onion, chilli and salt.","Shape into rolls, batter and crumb.","Shallow-fry until golden."]',
 '["short_eat","bakery","protein","snack"]', '🌯', 'warming', datetime('now'));
