-- TASK 15 SEED EXPANSION — fills audited gaps: vegan dinners were 0,
-- keto coverage thin, vegan protein anchors missing. Also fixes two
-- ingredients that made vegan-tagged recipes non-vegan (honey) and
-- improves vegan-gate readability (explicit plant-milk wording).

-- ── ingredient fixes on existing vegan-tagged recipes ──
UPDATE Recipe SET ingredients = '[{"item":"açaí pulp","amount":"100 g"},{"item":"banana","amount":"1, sliced"},{"item":"granola","amount":"30 g"},{"item":"chia seeds","amount":"1 tbsp"},{"item":"coconut flakes","amount":"2 tbsp"},{"item":"agave syrup","amount":"1 tsp"}]' WHERE name = 'Açaí Power Bowl';
UPDATE Recipe SET ingredients = '[{"item":"raw red rice","amount":"80 g"},{"item":"gotu kola / moringa leaves","amount":"1 cup"},{"item":"coconut milk","amount":"200 ml"},{"item":"kithul treacle","amount":"1 tsp"}]' WHERE name = 'Kola Kenda Herbal Porridge Bowl';

-- ── vegan dinners (pool was zero — caused missing-dinner delivery) ──
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_01', 'Tempeh & Broccoli Ginger Stir-Fry', 'Tumis Tempe Brokoli', 'Indonesia', 'asian', 'dinner', 'vegan', 520, 28, 52, 18, 9, 25,
 '[{"item":"tempeh","amount":"150 g"},{"item":"broccoli","amount":"150 g"},{"item":"ginger","amount":"10 g"},{"item":"garlic","amount":"2 cloves"},{"item":"soy sauce","amount":"1.5 tbsp"},{"item":"brown rice","amount":"150 g cooked"},{"item":"sesame seeds","amount":"1 tsp"},{"item":"sesame oil","amount":"1 tsp"}]',
 '["Steam broccoli 3 min; set aside.","Pan-sear sliced tempeh in sesame oil until golden.","Add ginger, garlic; toss 1 min.","Add broccoli + soy sauce; stir-fry 3 min.","Serve over brown rice; finish with sesame seeds."]',
 '["high_protein","high_fiber","plant_based"]', '🥦', 'any');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_02', 'Chickpea & Spinach Coconut Curry', 'Chana Palak Curry', 'India', 'indian', 'dinner', 'vegan', 540, 22, 68, 20, 12, 30,
 '[{"item":"chickpeas","amount":"200 g cooked"},{"item":"spinach","amount":"100 g"},{"item":"coconut milk","amount":"150 ml"},{"item":"onion","amount":"1"},{"item":"tomato","amount":"2"},{"item":"curry powder","amount":"2 tsp"},{"item":"brown rice","amount":"150 g cooked"}]',
 '["Sauté onion until translucent; add tomatoes + curry powder.","Simmer chickpeas in the masala 10 min.","Stir in coconut milk; simmer 5 min.","Fold spinach through until just wilted.","Serve over brown rice."]',
 '["iron_rich","high_fiber","plant_based"]', '🍛', 'warming');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_03', 'Black Bean & Sweet Potato Chili', 'Chili de Frijol Negro', 'Mexico', 'latin_american', 'dinner', 'vegan', 560, 24, 82, 14, 16, 35,
 '[{"item":"black beans","amount":"200 g cooked"},{"item":"sweet potato","amount":"200 g"},{"item":"tomato passata","amount":"200 ml"},{"item":"onion","amount":"1"},{"item":"smoked paprika","amount":"2 tsp"},{"item":"cumin","amount":"1 tsp"},{"item":"coriander","amount":"handful"}]',
 '["Dice sweet potato; roast or pan-soften 10 min.","Sauté onion + spices until fragrant.","Add passata, beans, potato; simmer 15 min.","Season; finish with coriander."]',
 '["high_fiber","iron_rich","plant_based"]', '🌶️', 'warming');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_04', 'Young Jackfruit Sri Lankan Curry', 'Polos Curry', 'Sri Lanka', 'asian', 'dinner', 'vegan', 530, 18, 78, 16, 11, 40,
 '[{"item":"young jackfruit","amount":"250 g"},{"item":"coconut milk","amount":"180 ml"},{"item":"red rice","amount":"150 g cooked"},{"item":"curry leaves","amount":"10"},{"item":"cinnamon","amount":"1 stick"},{"item":"chili powder","amount":"1 tsp"},{"item":"red onion","amount":"1"}]',
 '["Sauté onion, curry leaves, cinnamon in a little coconut milk.","Add jackfruit + spices; coat well.","Pour remaining coconut milk; simmer 25 min.","Serve with red rice."]',
 '["plant_based","high_fiber","iron_rich"]', '🌴', 'warming');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_05', 'Lentil Bolognese with Whole-Wheat Pasta', 'Pasta al Ragù di Lenticchie', 'Italy', 'mediterranean', 'dinner', 'vegan', 590, 26, 88, 14, 13, 30,
 '[{"item":"whole-wheat pasta","amount":"90 g dry"},{"item":"red lentils","amount":"80 g"},{"item":"tomato passata","amount":"200 ml"},{"item":"carrot","amount":"1"},{"item":"celery","amount":"1 stalk"},{"item":"garlic","amount":"2 cloves"},{"item":"olive oil","amount":"1 tbsp"},{"item":"basil","amount":"handful"}]',
 '["Sweat carrot, celery, garlic in olive oil.","Add lentils + passata; simmer 20 min until soft.","Cook pasta al dente.","Toss pasta through the ragù; finish with basil."]',
 '["high_fiber","plant_based","iron_rich"]', '🍝', 'any');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_06', 'Falafel & Tahini Mezze Plate', 'Falafel Mezze', 'Lebanon', 'middle_eastern', 'dinner', 'vegan', 570, 20, 62, 26, 12, 25,
 '[{"item":"falafel","amount":"6 pieces baked"},{"item":"tahini","amount":"2 tbsp"},{"item":"hummus","amount":"3 tbsp"},{"item":"whole-wheat pita","amount":"1"},{"item":"cucumber-tomato salad","amount":"150 g"},{"item":"pickled turnip","amount":"50 g"}]',
 '["Bake falafel 18 min at 200°C, turning once.","Whisk tahini with lemon + water into a sauce.","Plate falafel with salad, hummus, warm pita.","Drizzle tahini sauce over everything."]',
 '["high_fiber","plant_based"]', '🧆', 'any');

-- ── keto anchors (breakfast pool was 1, snack pool was 1) ──
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_keto_bfast_01', 'Spinach & Feta Egg Muffin Cups', 'Keto Egg Cups', 'Greece', 'mediterranean', 'breakfast', 'keto', 320, 22, 5, 24, 2, 25,
 '[{"item":"eggs","amount":"3"},{"item":"feta","amount":"40 g"},{"item":"spinach","amount":"60 g"},{"item":"butter","amount":"5 g"},{"item":"dill","amount":"to taste"}]',
 '["Whisk eggs; fold in crumbled feta + wilted spinach.","Pour into buttered muffin tin.","Bake 18 min at 180°C.","Rest 3 min before serving."]',
 '["high_protein","low_carb","vegetarian"]', '🥚', 'any');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_keto_lunch_01', 'Halloumi & Avocado Citrus Salad', 'Halloumi Avocado Salad', 'Cyprus', 'mediterranean', 'lunch', 'keto', 430, 20, 10, 36, 6, 10,
 '[{"item":"halloumi","amount":"80 g"},{"item":"avocado","amount":"0.5"},{"item":"rocket","amount":"60 g"},{"item":"olive oil","amount":"1.5 tbsp"},{"item":"lemon","amount":"0.5"},{"item":"pumpkin seeds","amount":"1 tbsp"}]',
 '["Sear halloumi slices 1–2 min per side.","Toss rocket with lemon + olive oil.","Top with avocado, halloumi, seeds.","Season and serve immediately."]',
 '["low_carb","vegetarian","high_fiber"]', '🥑', 'cooling');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_keto_dinner_01', 'Garlic Butter Salmon & Asparagus', 'Lohi parsakaali', 'Finland', 'western', 'dinner', 'keto', 480, 34, 6, 36, 3, 20,
 '[{"item":"salmon fillet","amount":"160 g"},{"item":"asparagus","amount":"150 g"},{"item":"butter","amount":"15 g"},{"item":"garlic","amount":"2 cloves"},{"item":"lemon","amount":"2 wedges"},{"item":"dill","amount":"to taste"}]',
 '["Sear salmon skin-side down in half the butter, 4 min.","Flip; add garlic + remaining butter; baste 3 min.","Pan-char asparagus in the same pan.","Plate with lemon + dill."]',
 '["high_protein","low_carb","omega3"]', '🐟', 'any');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_keto_dinner_02', 'Cauliflower Fried Rice with Chicken', 'Keto Fried Rice', 'Thailand', 'asian', 'dinner', 'keto', 450, 32, 12, 30, 5, 20,
 '[{"item":"cauliflower rice","amount":"250 g"},{"item":"chicken thigh","amount":"150 g"},{"item":"egg","amount":"1"},{"item":"tamari","amount":"1 tbsp"},{"item":"spring onion","amount":"2"},{"item":"coconut oil","amount":"1 tbsp"}]',
 '["Stir-fry diced chicken in coconut oil until cooked; set aside.","Scramble egg in the same wok.","Fry cauliflower rice hot + fast, 4 min.","Return chicken + egg; season with tamari; finish with spring onion."]',
 '["high_protein","low_carb"]', '🥘', 'any');

-- ── vegan high-protein anchors (lifts vegan days toward the protein band) ──
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_lunch_p1', 'Smoky Tofu & Edamame Protein Bowl', 'Tofu Edamame Bowl', 'Japan', 'asian', 'lunch', 'vegan', 520, 34, 48, 18, 10, 20,
 '[{"item":"firm tofu","amount":"200 g"},{"item":"edamame","amount":"100 g shelled"},{"item":"brown rice","amount":"140 g cooked"},{"item":"smoked paprika","amount":"1 tsp"},{"item":"tamari","amount":"1 tbsp"},{"item":"sesame","amount":"1 tsp"},{"item":"pickled ginger","amount":"10 g"}]',
 '["Press tofu; cube + dust with smoked paprika.","Pan-crisp tofu 6–8 min in a hot pan.","Blanch edamame.","Build bowl over rice; dress with tamari + sesame."]',
 '["high_protein","plant_based","iron_rich"]', '🧊', 'any');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_dinner_p2', 'Tempeh Kottu-Style Veggie Chop', 'Kottu Tempeh', 'Sri Lanka', 'asian', 'dinner', 'vegan', 540, 27, 62, 20, 11, 25,
 '[{"item":"tempeh","amount":"120 g"},{"item":"godamba roti / whole-wheat flatbread","amount":"2"},{"item":"leeks","amount":"50 g"},{"item":"cabbage","amount":"50 g"},{"item":"carrot","amount":"1"},{"item":"curry powder","amount":"2 tsp"},{"item":"coconut oil","amount":"1 tsp"}]',
 '["Chop tempeh + vegetables fine.","Sear tempeh in coconut oil until edges crisp.","Add vegetables + curry powder; toss hot.","Shred roti; chop everything together kottu-style until combined."]',
 '["high_protein","plant_based","high_fiber"]', '🥙', 'warming');
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_veg_snack_p3', 'Lupini Bean & Herb Protein Salad', 'Salata di Lupini', 'Italy', 'mediterranean', 'snack', 'vegan', 300, 24, 26, 10, 9, 10,
 '[{"item":"lupini beans","amount":"150 g cooked"},{"item":"parsley","amount":"handful"},{"item":"lemon","amount":"0.5"},{"item":"olive oil","amount":"1 tsp"},{"item":"chili flakes","amount":"pinch"},{"item":"celery","amount":"1 stalk"}]',
 '["Rinse lupini beans well.","Dress with lemon, oil, chili.","Fold through chopped parsley + celery.","Chill 10 min before eating."]',
 '["high_protein","plant_based","high_fiber"]', '🫛', 'cooling');

-- ── keto snack second option ──
INSERT INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES (
 'rc_t15_keto_snack_01', 'Tuna Egg Lettuce-Wrap Boats', 'Keto Tuna Boats', 'United States', 'western', 'snack', 'keto', 260, 24, 3, 17, 1, 10,
 '[{"item":"tuna","amount":"1 can in water"},{"item":"egg","amount":"1 boiled"},{"item":"lettuce cups","amount":"3 large leaves"},{"item":"olive oil mayo","amount":"1 tbsp"},{"item":"dijon","amount":"1 tsp"}]',
 '["Fl tuna with mayo + dijon.","Chop boiled egg through.","Spoon into lettuce cups.","Serve chilled."]',
 '["high_protein","low_carb"]', '🥬', 'cooling');
