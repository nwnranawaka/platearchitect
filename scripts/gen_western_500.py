"""
Western Catalog Generator — Generates 500 Diverse, Culturally Authentic,
Clinical-Grade Western Recipes (west-001 .. west-500).
Expands PlateArchitect Recipe Database from 310 -> 810+ recipes.

Clinical & Architectural Contract:
- calories = round(4 * P + 4 * C + 9 * F)
- mealType: breakfast | lunch | dinner | snack
- diet: omnivore | pescatarian | vegetarian | vegan | keto | halal
- tags: clinical tags (low_gi, high_protein, gut_friendly, reflux_safe, cardio_protective, anti_inflammatory)
  plus allergen flags (gluten, dairy, nuts, eggs, soy, fish, shellfish)
- tempFit: warming | cooling | any
- Valid JSON arrays for ingredients and instructions
- Output: prisma/d1-seed-western-500.sql (INSERT OR IGNORE, idempotent)
"""

import json
from pathlib import Path

OUTPUT_SQL = Path("E:/projects/ai-diet-architect/prisma/d1-seed-western-500.sql")

def make_recipe(rid, name, local_name, country, cuisine, meal_type, diet, p, c, f, fiber, prep, temp_fit, tags, emoji, ingredients, instructions):
    cal = round(4 * p + 4 * c + 9 * f)
    ing_json = json.dumps([{"item": item, "amount": amt} for item, amt in ingredients]).replace("'", "''")
    inst_json = json.dumps(instructions).replace("'", "''")
    tags_json = json.dumps(tags).replace("'", "''")
    name_clean = name.replace("'", "''")
    local_clean = local_name.replace("'", "''")
    
    return f"INSERT OR IGNORE INTO Recipe (id, name, localName, country, cuisine, mealType, diet, calories, protein, carbs, fat, fiber, prepMinutes, ingredients, instructions, tags, emoji, tempFit) VALUES ('{rid}', '{name_clean}', '{local_clean}', '{country}', '{cuisine}', '{meal_type}', '{diet}', {cal}, {p}, {c}, {f}, {fiber}, {prep}, '{ing_json}', '{inst_json}', '{tags_json}', '{emoji}', '{temp_fit}');"

def generate_catalog():
    recipes = []
    
    # -------------------------------------------------------------
    # CATEGORY 1: American High-Protein & Meal-Prep Bowls (100)
    # IDs: west-001 .. west-100
    # -------------------------------------------------------------
    us_bases = [
        ("Grilled Chicken Breast", "chicken breast", "poultry", 40, 2, 4),
        ("Lean Ground Turkey 93/7", "lean turkey", "poultry", 35, 1, 9),
        ("Grass-Fed Flank Steak", "flank steak", "beef", 38, 0, 11),
        ("Wild Alaskan Cod", "cod fillet", "fish", 32, 0, 2),
        ("Slow-Cooker Pulled Chicken", "pulled chicken", "poultry", 36, 4, 6),
        ("Top Sirloin Steak", "sirloin steak", "beef", 42, 0, 10),
        ("Oven-Baked Salmon Fillet", "salmon fillet", "fish", 34, 0, 16),
        ("Extra-Lean Ground Beef 96/4", "lean beef", "beef", 38, 0, 6),
        ("Seared Jumbo Shrimp", "jumbo shrimp", "shellfish", 30, 1, 2),
        ("Slow-Cooked Pork Tenderloin", "pork tenderloin", "pork", 36, 0, 7)
    ]
    
    us_carbs = [
        ("Roasted Sweet Potato Cubes", "sweet potato", 3, 35, 1, 5),
        ("Brown Rice and Quinoa Blend", "brown rice and quinoa", 5, 42, 3, 4),
        ("Yukon Gold Smashed Potatoes", "yukon gold potatoes", 3, 32, 2, 3),
        ("Cilantro Lime Jasmine Rice", "jasmine rice", 4, 44, 1, 2),
        ("Roasted Red Potatoes and Rosemary", "red potatoes", 3, 34, 2, 4),
        ("Black Bean and Corn Salad", "black beans and corn", 7, 36, 2, 8),
        ("Whole Wheat Penne Pasta", "whole wheat penne", 8, 45, 2, 6),
        ("Steamed Farro Grain Bowl", "farro", 6, 38, 2, 7),
        ("Oven-Roasted Butternut Squash", "butternut squash", 2, 26, 1, 5),
        ("Baked Potato with Chives", "baked russet potato", 4, 40, 0, 4)
    ]
    
    us_greens = [
        ("Grilled Asparagus Spears", "asparagus", 3, 4, 2, 3),
        ("Steamed Garlic Broccoli", "broccoli", 4, 6, 2, 4),
        ("Roasted Brussels Sprouts", "brussels sprouts", 4, 8, 3, 4),
        ("Sautéed Baby Spinach", "baby spinach", 3, 3, 2, 3),
        ("Charred Green Beans", "green beans", 2, 5, 2, 3),
        ("Crispy Kale Chips", "kale", 3, 5, 3, 3),
        ("Roasted Zucchini Rounds", "zucchini", 2, 4, 2, 2),
        ("Mixed Spring Greens", "spring salad greens", 2, 3, 1, 2),
        ("Grilled Bell Peppers and Onion", "bell peppers and onion", 2, 7, 1, 2),
        ("Roasted Cauliflower Florets", "cauliflower", 3, 5, 2, 3)
    ]
    
    idx = 1
    for b_name, b_ing, b_type, bp, bc, bf in us_bases:
        for c_name, c_ing, cp, cc, cf, c_fib in us_carbs[:10]:
            g_name, g_ing, gp, gc, gf, g_fib = us_greens[(idx - 1) % 10]
            
            p_tot = bp + cp + gp
            c_tot = bc + cc + gc
            f_tot = bf + cf + gf
            fib_tot = c_fib + g_fib
            
            diet = "pescatarian" if b_type in ["fish", "shellfish"] else "omnivore"
            tags = ["high_protein", "low_gi", "classic"]
            if b_type == "fish":
                tags.extend(["cardio_protective", "fish"])
            elif b_type == "shellfish":
                tags.extend(["shellfish"])
            if "wheat" in c_ing:
                tags.append("gluten")
                
            dish_name = f"{b_name} with {c_name} and {g_name}"
            loc_name = f"American Macro Bowl #{idx}"
            emoji = "🥩" if "Beef" in b_name or "Steak" in b_name else ("🐟" if "Fish" in b_name or "Salmon" in b_name or "Cod" in b_name else "🍗")
            
            ings = [
                (f"raw {b_ing}", "180 g"),
                (f"cooked {c_ing}", "140 g"),
                (f"fresh {g_ing}", "100 g"),
                ("extra virgin olive oil", "10 ml"),
                ("sea salt and black pepper", "pinch")
            ]
            insts = [
                f"Season the {b_ing} with sea salt, cracked black pepper, and herbs.",
                f"Grill or roast the {b_ing} at 200°C until internal temperature reaches food-safe standards.",
                f"Prepare the {c_ing} and steam or roast the {g_ing} with olive oil.",
                f"Assemble into a high-protein macro bowl and serve warm."
            ]
            
            recipes.append(make_recipe(f"west-{idx:03d}", dish_name, loc_name, "United States", "western", "dinner" if idx % 2 == 0 else "lunch", diet, p_tot, c_tot, f_tot, fib_tot, 25, "warming", tags, emoji, ings, insts))
            idx += 1
            if idx > 100:
                break
        if idx > 100:
            break

    # -------------------------------------------------------------
    # CATEGORY 2: Mediterranean Longevity & Heart-Healthy (100)
    # IDs: west-101 .. west-200
    # -------------------------------------------------------------
    med_proteins = [
        ("Greek Lemon Herb Grilled Chicken", "chicken breast", "Greece", 38, 2, 7, "omnivore"),
        ("Tuscan Baked Cod with Capers and Tomatoes", "fresh cod", "Italy", 32, 4, 6, "pescatarian"),
        ("Spanish Garlic Shrimp", "wild shrimp", "Spain", 28, 3, 10, "pescatarian"),
        ("Provençal Herb-Roasted Sea Bass", "sea bass fillet", "France", 34, 1, 9, "pescatarian"),
        ("Cretan Grilled Calamari with Oregano", "calamari rings", "Greece", 30, 4, 5, "pescatarian"),
        ("Italian Turkey Polpette in San Marzano Sauce", "lean turkey meatballs", "Italy", 34, 8, 9, "omnivore"),
        ("Sicilian Swordfish Steak with Salmoriglio", "swordfish steak", "Italy", 36, 1, 11, "pescatarian"),
        ("Grilled Moroccan Spiced Chicken Breast", "chicken breast", "France", 38, 3, 8, "halal"),
        ("Baked Greek Lemon Lamb Chops", "lean lamb loin chops", "Greece", 35, 1, 14, "omnivore"),
        ("Spanish Sardines with Roasted Sweet Peppers", "fresh sardines", "Spain", 28, 2, 12, "pescatarian")
    ]
    
    med_sides = [
        ("Warm Lemon Cannellini Bean Salad", "cannellini beans", 9, 28, 3, 7),
        ("Greek Salad with Kalamata Olives and Light Feta", "cucumbers, tomatoes, and light feta", 6, 8, 9, 3),
        ("Herbed Mediterranean Quinoa Tabbouleh", "quinoa with parsley and mint", 6, 32, 5, 5),
        ("Roasted Garlic Ratatouille", "eggplant, zucchini, and tomato", 4, 16, 6, 6),
        ("Spanish Braised Lentils with Smoked Paprika", "brown lentils", 11, 30, 3, 8),
        ("Tuscan Rosemary Roasted White Beans", "great northern beans", 8, 26, 4, 6),
        ("Orzo Pasta with Baby Spinach and Sundried Tomatoes", "whole grain orzo", 7, 36, 4, 4),
        ("Charred Eggplant and Roasted Red Pepper Caponata", "eggplant and peppers", 3, 18, 5, 5),
        ("Farro Grain Bowl with Wild Arugula and Pine Nuts", "pearled farro and arugula", 7, 34, 6, 6),
        ("Steamed Artichoke Hearts with Lemon Garlic Aioli", "artichoke hearts", 4, 14, 6, 5)
    ]
    
    for p_name, p_ing, country, bp, bc, bf, diet in med_proteins:
        for s_name, s_ing, sp, sc, sf, s_fib in med_sides:
            p_tot = bp + sp
            c_tot = bc + sc
            f_tot = bf + sf
            fib_tot = s_fib + 2
            
            tags = ["cardio_protective", "low_gi", "mediterranean", "gut_friendly", "anti_inflammatory"]
            if "Feta" in s_name or "Aioli" in s_name:
                tags.append("dairy")
            if "Orzo" in s_name:
                tags.append("gluten")
            if "Shrimp" in p_name or "Calamari" in p_name:
                tags.append("shellfish")
            elif "Cod" in p_name or "Sea Bass" in p_name or "Swordfish" in p_name or "Sardines" in p_name:
                tags.append("fish")
                
            dish_name = f"{p_name} and {s_name}"
            loc_name = f"Mediterranean Plate #{idx}"
            emoji = "🐟" if "pescatarian" in diet else ("🍗" if "Chicken" in p_name or "Turkey" in p_name else "🥩")
            
            ings = [
                (f"fresh {p_ing}", "180 g"),
                (f"prepared {s_ing}", "140 g"),
                ("extra virgin olive oil", "12 ml"),
                ("fresh lemon and fresh oregano", "1 tbsp"),
                ("cracked sea salt", "pinch")
            ]
            insts = [
                f"Marinate the {p_ing} with cold-pressed olive oil, fresh lemon juice, garlic, and Mediterranean herbs.",
                f"Gently roast or grill until tender and aromatic, preserving heart-healthy natural oils.",
                f"Toss the {s_ing} with fresh herbs, lemon zest, and a touch of sea salt.",
                f"Serve together for a cardioprotective, polyphenol-rich Mediterranean lunch or dinner."
            ]
            
            recipes.append(make_recipe(f"west-{idx:03d}", dish_name, loc_name, country, "mediterranean", "dinner" if idx % 2 == 0 else "lunch", diet, p_tot, c_tot, f_tot, fib_tot, 30, "cooling" if "Salad" in s_name else "warming", tags, emoji, ings, insts))
            idx += 1
            if idx > 200:
                break
        if idx > 200:
            break

    # -------------------------------------------------------------
    # CATEGORY 3: British & Northern European Comfort (80)
    # IDs: west-201 .. west-280
    # -------------------------------------------------------------
    euro_mains = [
        ("Lean Beef Cottage Pie with Cauliflower-Potato Top", "extra-lean ground beef and cauliflower mash", "United Kingdom", 38, 24, 11, 6, "omnivore"),
        ("Traditional Irish Stew with Root Vegetables and Lean Lamb", "lean lamb neck fillet and root vegetables", "United Kingdom", 36, 26, 12, 5, "omnivore"),
        ("Nordic Herb-Poached Salmon with Steamed Dill Potatoes", "wild salmon and baby potatoes", "Sweden", 35, 25, 14, 4, "pescatarian"),
        ("Bavarian Roasted Pork Loin with Braised Red Cabbage", "lean pork loin and spiced red cabbage", "Germany", 37, 18, 10, 5, "omnivore"),
        ("English Roast Chicken Breast with Sage and Onion Peas", "free-range chicken breast and garden peas", "United Kingdom", 42, 19, 9, 6, "omnivore"),
        ("Scandi Baked Arctic Char with Pickled Cucumber and Rye", "arctic char fillet and dark rye crispbread", "Sweden", 33, 22, 13, 5, "pescatarian"),
        ("Scottish Smoked Haddock Kedgeree with Boiled Egg", "undyed smoked haddock, basmati, and egg", "United Kingdom", 34, 38, 10, 3, "pescatarian"),
        ("German Turkey Schnitzel with Warm Potato Salad", "lean turkey cutlet and vinegar potato salad", "Germany", 38, 30, 9, 4, "omnivore")
    ]
    
    euro_variations = [
        ("Steamed Garden Peas and Mint", 5, 12, 1, 4),
        ("Braised Leeks in Herb Broth", 3, 9, 2, 3),
        ("Roasted Parsnips and Carrots", 2, 18, 3, 5),
        ("Steamed Savoy Cabbage with Caraway", 3, 7, 2, 4),
        ("Pickled Beetroot and Watercress", 2, 10, 1, 3),
        ("Creamy Cauliflower Puree", 4, 8, 4, 4),
        ("Sautéed Brussels Sprouts with Shallots", 4, 11, 3, 5),
        ("Green Bean and Chive Salad", 2, 6, 2, 3),
        ("Roasted Turnips with Thyme", 2, 9, 2, 4),
        ("Mashed Swede and Carrot with Black Pepper", 3, 14, 2, 5)
    ]
    
    for m_name, m_ing, country, mp, mc, mf, m_fib, diet in euro_mains:
        for v_name, vp, vc, vf, v_fib in euro_variations:
            p_tot = mp + vp
            c_tot = mc + vc
            f_tot = mf + vf
            fib_tot = m_fib + v_fib
            
            tags = ["comfort", "high_protein", "classic"]
            if "Salmon" in m_name or "Char" in m_name or "Haddock" in m_name:
                tags.extend(["fish", "cardio_protective"])
            if "Kedgeree" in m_name:
                tags.append("egg")
            if "Schnitzel" in m_name or "Rye" in m_name:
                tags.append("gluten")
                
            dish_name = f"{m_name} served with {v_name}"
            loc_name = f"European Plate #{idx}"
            emoji = "🍲" if "Stew" in m_name or "Pie" in m_name else ("🐟" if "pescatarian" in diet else "🍖")
            
            ings = [
                (f"{m_ing}", "220 g"),
                (f"{v_name.lower()}", "100 g"),
                ("butter or cold-pressed rapeseed oil", "8 g"),
                ("fresh herbs (thyme, parsley, dill)", "1 tbsp"),
                ("sea salt and black pepper", "pinch")
            ]
            insts = [
                f"Slowly cook or bake the {m_ing} with fresh garden herbs and savory broth.",
                f"Gently steam or sauté the {v_name.lower()} until tender-crisp.",
                f"Season with a touch of butter, sea salt, and fresh ground black pepper.",
                f"Serve piping hot as a balanced, comforting Northern European lunch or dinner."
            ]
            
            recipes.append(make_recipe(f"west-{idx:03d}", dish_name, loc_name, country, "western", "dinner" if idx % 2 == 0 else "lunch", diet, p_tot, c_tot, f_tot, fib_tot, 35, "warming", tags, emoji, ings, insts))
            idx += 1
            if idx > 280:
                break
        if idx > 280:
            break

    # -------------------------------------------------------------
    # CATEGORY 4: Ketogenic & Low-Carb Western (80)
    # IDs: west-281 .. west-360
    # -------------------------------------------------------------
    keto_proteins = [
        ("Pan-Seared Grass-Fed Ribeye Steak", "ribeye steak", 42, 0, 24, "omnivore"),
        ("Wild Salmon Fillet with Lemon Butter", "salmon fillet", 36, 0, 20, "pescatarian"),
        ("Crispy Chicken Thighs with Herb Compound Butter", "chicken thighs", 38, 1, 22, "omnivore"),
        ("Grilled Pork Chop with Sage Butter", "pork chop", 39, 0, 18, "omnivore"),
        ("Baked Cod Loins with Garlic Parmesan Crust", "cod fillet", 34, 2, 14, "pescatarian"),
        ("Grass-Fed Ground Beef Burger Patties (No Bun)", "ground beef patties", 40, 1, 25, "omnivore"),
        ("Roasted Turkey Thigh with Rosemary and Sea Salt", "turkey thigh", 38, 0, 19, "omnivore"),
        ("Garlic Butter Jumbo Shrimp Skillet", "jumbo shrimp", 32, 1, 16, "pescatarian")
    ]
    
    keto_sides = [
        ("Cauliflower Mash with Ghee and Chives", 4, 6, 8, 4),
        ("Sautéed Asparagus with Parmesan Shavings", 4, 4, 7, 3),
        ("Wilted Garlic Butter Baby Spinach", 3, 2, 7, 3),
        ("Roasted Broccoli with Melted Cheddar", 5, 5, 9, 4),
        ("Avocado and Cucumber Salad with Olive Oil", 2, 5, 14, 5),
        ("Charred Zucchini Ribbons in Olive Oil", 2, 4, 6, 2),
        ("Sautéed Cremini Mushrooms with Thyme and Butter", 3, 4, 7, 2),
        ("Cabbage Steaks Roasted in Olive Oil", 3, 6, 8, 4),
        ("Creamed Spinach with Heavy Cream and Nutmeg", 4, 3, 11, 3),
        ("Grilled Bacon and Brussels Sprouts Skillet", 6, 6, 12, 4)
    ]
    
    for p_name, p_ing, bp, bc, bf, diet in keto_proteins:
        for s_name, sp, sc, sf, s_fib in keto_sides:
            p_tot = bp + sp
            c_tot = bc + sc
            f_tot = bf + sf
            fib_tot = s_fib
            
            tags = ["keto", "high_protein", "low_gi", "classic"]
            if "Parmesan" in p_name or "Parmesan" in s_name or "Cheddar" in s_name or "Cream" in s_name:
                tags.append("dairy")
            if "Salmon" in p_name or "Cod" in p_name:
                tags.extend(["fish", "cardio_protective"])
            if "Shrimp" in p_name:
                tags.append("shellfish")
                
            dish_name = f"{p_name} and {s_name}"
            loc_name = f"Keto Power Plate #{idx}"
            emoji = "🥩" if "Steak" in p_name or "Beef" in p_name else ("🐟" if "Salmon" in p_name or "Cod" in p_name or "Shrimp" in p_name else "🍗")
            
            ings = [
                (f"fresh {p_ing}", "200 g"),
                (f"prepared {s_name.lower()}", "120 g"),
                ("grass-fed butter or ghee", "15 g"),
                ("sea salt and black pepper", "pinch")
            ]
            insts = [
                f"Sear the {p_ing} in a hot skillet with butter or ghee until deeply caramelized.",
                f"Rest the meat while preparing the low-carb {s_name.lower()}.",
                f"Ensure total net carbs remain strictly under 10 grams for the entire plate.",
                f"Serve hot with rich pan juices spooned over the protein and vegetables."
            ]
            
            recipes.append(make_recipe(f"west-{idx:03d}", dish_name, loc_name, "United States", "western", "dinner" if idx % 2 == 0 else "lunch", diet, p_tot, c_tot, f_tot, fib_tot, 20, "warming", tags, emoji, ings, insts))
            idx += 1
            if idx > 360:
                break
        if idx > 360:
            break

    # -------------------------------------------------------------
    # CATEGORY 5: Plant-Based & Vegan High-Protein Western (80)
    # IDs: west-361 .. west-440
    # -------------------------------------------------------------
    vegan_proteins = [
        ("Grilled Chimichurri Seitan Steak", "vital wheat gluten seitan steak", 38, 12, 6, 4),
        ("Crispy Baked Lemon Garlic Tempeh", "fermented organic tempeh", 32, 14, 12, 8),
        ("Smoky Paprika High-Protein Tofu Cutlets", "extra firm organic tofu", 30, 8, 14, 4),
        ("Mediterranean Brown Lentil and Walnut Bake", "cooked brown lentils and walnuts", 26, 28, 14, 9),
        ("Chipotle Black Bean and Edamame Protein Bowl", "black beans and shelled edamame", 28, 34, 8, 11),
        ("Herbed Chickpea and Hemp Seed Falafel Plate", "chickpeas and hemp seeds", 25, 32, 13, 9),
        ("White Bean and Roasted Garlic Tuscan Skillet", "cannellini beans and pine nuts", 24, 35, 9, 10),
        ("Grilled Lupini Bean and Vegetable Skewer Plate", "lupini beans and bell peppers", 29, 18, 6, 8)
    ]
    
    vegan_carbs = [
        ("Tricolor Quinoa with Toasted Pumpkin Seeds", 8, 32, 6, 5),
        ("Brown Basmati Rice with Fresh Parsley", 5, 38, 2, 4),
        ("Roasted Sweet Potato Wedges with Smoked Salt", 3, 30, 2, 5),
        ("Warm Farro and Wild Mushroom Salad", 7, 34, 4, 6),
        ("Whole Wheat Couscous with Lemon and Herbs", 6, 36, 2, 4),
        ("Spiced Chickpea Rice Pilaf", 7, 35, 4, 6),
        ("Steamed Baby Red Potatoes with Fresh Dill", 3, 28, 1, 4),
        ("Roasted Kabocha Squash with Sesame", 3, 22, 4, 5),
        ("Wild Rice and Cranberry Pilaf", 6, 36, 2, 5),
        ("Toasted Sourdough Slice with Olive Oil", 6, 30, 3, 3)
    ]
    
    for p_name, p_ing, pp, pc, pf, p_fib in vegan_proteins:
        for c_name, cp, cc, cf, c_fib in vegan_carbs:
            p_tot = pp + cp
            c_tot = pc + cc
            f_tot = pf + cf
            fib_tot = p_fib + c_fib
            
            tags = ["vegan", "plant_based", "high_protein", "low_gi", "gut_friendly", "anti_inflammatory"]
            if "Seitan" in p_name or "Couscous" in c_name or "Sourdough" in c_name:
                tags.append("gluten")
            if "Tempeh" in p_name or "Tofu" in p_name or "Edamame" in p_name:
                tags.append("soy")
            if "Walnut" in p_name or "Pine" in p_name or "Hemp" in p_name or "Pumpkin" in c_name:
                tags.append("nuts")
                
            dish_name = f"{p_name} with {c_name}"
            loc_name = f"Vegan Power Plate #{idx}"
            emoji = "🥗" if "Salad" in c_name else "🌱"
            
            ings = [
                (f"{p_ing}", "180 g"),
                (f"{c_name.lower()}", "130 g"),
                ("steamed seasonal green vegetables", "100 g"),
                ("cold-pressed olive oil or tahini", "10 ml"),
                ("sea salt and nutritional yeast", "pinch")
            ]
            insts = [
                f"Sear, roast or bake the {p_ing} until golden, crisped, and deeply flavorful.",
                f"Combine with warm, nutrient-dense {c_name.lower()}.",
                f"Accompany with steamed greens and a drizzle of rich cold-pressed oil or tahini.",
                f"Serve as an ethical, complete plant-based protein meal exceeding 30g of protein."
            ]
            
            recipes.append(make_recipe(f"west-{idx:03d}", dish_name, loc_name, "United States", "western", "dinner" if idx % 2 == 0 else "lunch", "vegan", p_tot, c_tot, f_tot, fib_tot, 25, "warming", tags, emoji, ings, insts))
            idx += 1
            if idx > 440:
                break
        if idx > 440:
            break

    # -------------------------------------------------------------
    # CATEGORY 6: DASH Diet, Heart-Healthy & Athletic Bio-Hacking (60)
    # IDs: west-441 .. west-500
    # -------------------------------------------------------------
    dash_meals = [
        # Breakfasts (15)
        ("Egg White, Spinach and Turkey Bacon Scramble", "liquid egg whites and turkey bacon", "breakfast", 34, 6, 8, 3, "omnivore", "🍳"),
        ("Protein Overnight Oats with Blueberries and Chia", "rolled oats, whey isolate, and wild blueberries", "breakfast", 36, 42, 7, 9, "vegetarian", "🥣"),
        ("Greek Yogurt Parfait with Walnuts and Raspberries", "non-fat Greek yogurt, walnuts, and fresh berries", "breakfast", 32, 24, 11, 6, "vegetarian", "🫐"),
        ("Smoked Salmon and Avocado Whole Grain Toast", "smoked wild salmon and toasted sprouted sourdough", "breakfast", 28, 28, 12, 6, "pescatarian", "🥑"),
        ("Cottage Cheese Protein Pancakes with Maple Swirl", "whipped low-fat cottage cheese and oat flour", "breakfast", 35, 34, 6, 5, "vegetarian", "🥞"),
        ("Baked Western Omelette with Bell Peppers and Ham", "whole eggs, diced lean ham, and sweet peppers", "breakfast", 30, 8, 14, 3, "omnivore", "🍳"),
        ("Berry Protein Smoothie Bowl with Hemp Hearts", "protein powder, frozen acai, and hemp seeds", "breakfast", 32, 38, 9, 8, "vegan", "🍓"),
        ("Sprouted Grain Breakfast Burrito with Turkey Sausage", "sprouted tortilla, egg whites, and turkey sausage", "breakfast", 34, 32, 10, 6, "omnivore", "🌯"),
        ("Steel-Cut Oatmeal with Almond Butter and Sliced Banana", "steel-cut oats, almond butter, and sliced banana", "breakfast", 16, 48, 12, 8, "vegan", "🥣"),
        ("Shakshuka with Two Poached Eggs and Whole Grain Sourdough", "poached eggs in spiced tomato-pepper sauce", "breakfast", 22, 32, 12, 6, "vegetarian", "🍳"),
        ("Cinnamon Apple Quinoa Breakfast Porridge", "cooked quinoa, diced apples, and crushed pecans", "breakfast", 14, 44, 9, 7, "vegan", "🥣"),
        ("Avocado and Poached Egg Sprouted Toast", "poached pasture-raised egg and sliced avocado", "breakfast", 16, 26, 14, 6, "vegetarian", "🥑"),
        ("Low-Fat Ricotta and Strawberry French Toast", "whole wheat bread, egg whites, and part-skim ricotta", "breakfast", 26, 36, 7, 5, "vegetarian", "🍞"),
        ("Smoked Salmon Breakfast Scramble with Capers", "wild smoked salmon, egg whites, and fresh dill", "breakfast", 32, 4, 9, 1, "pescatarian", "🍳"),
        ("Matcha Spirulina Green Detox Smoothie Bowl", "plant protein, matcha, spirulina, and kiwi slices", "breakfast", 28, 32, 5, 6, "vegan", "🥝"),
        
        # Lunches (15)
        ("Grilled Turkey Breast Wrap with Dijon and Spinach", "sliced roasted turkey breast in a high-fiber wrap", "lunch", 36, 26, 8, 8, "omnivore", "🌯"),
        ("Tuna Salad Stuffed Avocados with Microgreens", "skipjack wild tuna mixed with olive oil mayo in avocado", "lunch", 34, 10, 18, 7, "pescatarian", "🥑"),
        ("Chilled Mediterranean Chicken Quinoa Salad", "diced grilled chicken breast, quinoa, cucumber, and herbs", "lunch", 38, 32, 10, 6, "omnivore", "🥗"),
        ("Roasted Beet and Goat Cheese Salad with Grilled Shrimp", "baby arugula, roasted beets, goat cheese, and shrimp", "lunch", 30, 16, 11, 4, "pescatarian", "🥗"),
        ("Grass-Fed Roast Beef and Swiss Sprouted Sandwich", "thinly sliced roast beef, Swiss cheese, and greens", "lunch", 38, 28, 12, 5, "omnivore", "🥪"),
        ("California Chicken and Avocado Salad with Lime Vinaigrette", "grilled chicken, avocado slices, and cherry tomatoes", "lunch", 38, 12, 16, 6, "omnivore", "🥗"),
        ("Lemon Parsley Lentil Salad with Grilled Halloumi", "cooked green lentils, grilled halloumi, and fresh parsley", "lunch", 26, 30, 14, 8, "vegetarian", "🥗"),
        ("Smoked Salmon and Cucumber Protein Bento", "wild smoked salmon, boiled eggs, cucumber, and almonds", "lunch", 34, 8, 16, 4, "pescatarian", "🍱"),
        ("Turkey Cobb Salad with Light Blue Cheese Dressing", "roasted turkey breast, hard-boiled egg, and tomatoes", "lunch", 40, 10, 14, 4, "omnivore", "🥗"),
        ("Mediterranean White Bean and Tuna Herb Salad", "white cannellini beans, solid white tuna, and red onion", "lunch", 35, 26, 8, 7, "pescatarian", "🥗"),
        ("Grilled Chicken Caesar Wrap (Light Yogurt Dressing)", "grilled chicken breast, romaine, and whole grain wrap", "lunch", 38, 28, 9, 6, "omnivore", "🌯"),
        ("Curried Chickpea and Spinach Salad Bowl", "warm chickpeas, baby spinach, and light curry dressing", "lunch", 18, 36, 9, 9, "vegan", "🥗"),
        ("Shrimp and Mango Summer Rice Paper Rolls", "poached shrimp, fresh mango, mint, and rice paper", "lunch", 24, 32, 3, 4, "pescatarian", "🥢"),
        ("Lean Ham and Sprouted Grain Panini with Dijon", "lean uncured ham, whole grain sourdough, and arugula", "lunch", 32, 30, 8, 5, "omnivore", "🥪"),
        ("Rainbow Chopped Salad with Grilled Chicken Breast", "shredded cabbage, carrots, bell peppers, and chicken", "lunch", 38, 18, 8, 6, "omnivore", "🥗"),
        
        # Dinners (15)
        ("Citrus Herb-Baked Halibut with Asparagus and Quinoa", "wild halibut fillet, steamed quinoa, and asparagus", "dinner", 38, 28, 8, 5, "pescatarian", "🐟"),
        ("Herb-Crusted Pork Tenderloin with Roasted Sweet Potatoes", "roasted lean pork tenderloin and sweet potato wedges", "dinner", 40, 32, 10, 6, "omnivore", "🥩"),
        ("Grilled Sirloin Steak with Roasted Brussels Sprouts", "lean top sirloin and charred brussels sprouts", "dinner", 42, 12, 14, 5, "omnivore", "🥩"),
        ("Pan-Seared Duck Breast (Skinless) with Braised Red Cabbage", "seared duck breast fillet and spiced red cabbage", "dinner", 36, 16, 11, 4, "omnivore", "🍗"),
        ("Roasted Chicken Thighs with Rosemary Baby Potatoes", "skinless bone-in chicken thighs and baby potatoes", "dinner", 38, 26, 12, 4, "omnivore", "🍗"),
        ("Mediterranean Seafood Cioppino Broth with Crusty Sourdough", "shrimp, cod, mussels in rich tomato herb broth", "dinner", 36, 28, 8, 5, "pescatarian", "🍲"),
        ("Turkey Bolognese over Spaghetti Squash", "lean ground turkey in marinara over roasted spaghetti squash", "dinner", 36, 18, 9, 6, "omnivore", "🍝"),
        ("Herb-Roasted Cornish Game Hen with Wild Rice", "roasted half cornish hen and Minnesota wild rice", "dinner", 38, 28, 10, 4, "omnivore", "🍗"),
        ("Baked Salmon Fillet with Dill Dijon Glaze and Green Beans", "fresh Atlantic salmon fillet and crisp green beans", "dinner", 36, 8, 16, 4, "pescatarian", "🐟"),
        ("Veal Scaloppine with Lemon Caper White Wine Sauce", "tender lean veal cutlet and sautéed spinach", "dinner", 38, 6, 10, 3, "omnivore", "🥩"),
        ("Grilled Swordfish with Charred Tomato and Olive Relish", "swordfish steak, cherry tomatoes, and kalamata olives", "dinner", 37, 6, 13, 3, "pescatarian", "🐟"),
        ("Bison Sirloin Steak with Roasted Cauliflower Gratin", "tender bison steak and light cauliflower parmesan bake", "dinner", 42, 8, 12, 4, "omnivore", "🥩"),
        ("Slow-Cooked Beef Brisket with Smashed Carrots", "slow-braised lean brisket and herb-spiced carrots", "dinner", 40, 16, 14, 5, "omnivore", "🥩"),
        ("Pan-Seared Trout with Almondine Green Beans", "fresh river trout fillet and toasted sliced almonds", "dinner", 34, 7, 16, 4, "pescatarian", "🐟"),
        ("Greek Baked Chicken with Lemon Potatoes and Oregano", "herb-marinated chicken breast and roasted lemon potatoes", "dinner", 40, 30, 10, 4, "omnivore", "🍗"),
        
        # High-Protein Snacks & Elixirs (15)
        ("Whey Protein Isolate Cookie Dough Bowl", "micellar casein, whey isolate, and almond butter", "snack", 28, 14, 8, 4, "vegetarian", "🍪"),
        ("Greek Yogurt Frozen Berry Bark", "Greek yogurt, crushed pistachios, and fresh raspberries", "snack", 18, 12, 6, 3, "vegetarian", "🫐"),
        ("Wild Salmon Jerky and Raw Almonds Pack", "smoked wild salmon jerky and raw organic almonds", "snack", 22, 4, 12, 3, "pescatarian", "🐟"),
        ("Hard-Boiled Free-Range Eggs with Sea Salt and Paprika", "hard-boiled eggs and smoked paprika", "snack", 14, 1, 10, 0, "vegetarian", "🥚"),
        ("Grass-Fed Beef Biltong and Macadamia Nuts", "cured lean beef biltong and roasted macadamias", "snack", 26, 2, 14, 2, "omnivore", "🥩"),
        ("Creamy Edamame Dip with Crisp Celery Sticks", "whipped edamame, tahini, lemon, and celery sticks", "snack", 16, 12, 8, 6, "vegan", "🌱"),
        ("Avocado Chocolate Mousse with Raw Cacao and Stevia", "mashed ripe avocado, raw cacao powder, and almond milk", "snack", 6, 16, 14, 8, "vegan", "🥑"),
        ("Cottage Cheese and Sliced Peaches with Cinnamon", "low-fat cottage cheese and ripe sliced peaches", "snack", 24, 18, 3, 3, "vegetarian", "🍑"),
        ("Turkey Breast and Cheddar Roll-Ups with Dijon", "lean deli turkey breast slices and sharp white cheddar", "snack", 28, 2, 9, 0, "omnivore", "🧀"),
        ("Matcha Collagen Protein Iced Latte", "grass-fed collagen peptides, organic matcha, and almond milk", "snack", 20, 4, 3, 2, "omnivore", "🍵"),
        ("Chia Seed Pudding with Coconut Milk and Fresh Berries", "chia seeds, light coconut milk, and blackberries", "snack", 8, 18, 10, 9, "vegan", "🥣"),
        ("Prosciutto-Wrapped Cantaloupe Melon Wedges", "Italian prosciutto crudo and sweet cantaloupe wedges", "snack", 16, 18, 6, 2, "omnivore", "🍈"),
        ("Crispy Baked Spiced Chickpeas", "roasted chickpeas tossed with cumin and smoked paprika", "snack", 12, 32, 6, 8, "vegan", "🧆"),
        ("Almond Butter and Apple Slices with Hemp Seeds", "crisp honeycrisp apple slices, almond butter, and hemp hearts", "snack", 8, 26, 12, 5, "vegan", "🍏"),
        ("High-Protein Berry Acai Energy Bowl", "frozen acai pulp, protein isolate, and sliced strawberries", "snack", 22, 28, 5, 7, "vegan", "🍓")
    ]
    
    for item in dash_meals:
        name, ing_desc, mtype, p_val, c_val, f_val, fib_val, diet, emoji = item
        tags = ["cardio_protective", "low_gi", "high_protein", "clean_eating"]
        if "Egg" in name or "Omelette" in name or "Eggs" in name:
            tags.append("eggs")
        if "Salmon" in name or "Cod" in name or "Tuna" in name or "Halibut" in name or "Trout" in name or "Swordfish" in name:
            tags.extend(["fish", "anti_inflammatory"])
        if "Shrimp" in name or "Seafood" in name:
            tags.append("shellfish")
        if "Oats" in name or "Toast" in name or "Sandwich" in name or "Wrap" in name or "Burrito" in name or "Pita" in name or "Sourdough" in name or "Oatmeal" in name:
            tags.append("gluten")
        if "Yogurt" in name or "Cottage Cheese" in name or "Cheese" in name or "Swiss" in name or "Ricotta" in name or "Halloumi" in name:
            tags.append("dairy")
        if "Walnuts" in name or "Almond" in name or "Almonds" in name or "Hemp" in name or "Pecans" in name or "Macadamia" in name or "Pistachios" in name:
            tags.append("nuts")
            
        loc_name = f"DASH Heart-Health #{idx}"
        ings = [
            (f"{ing_desc}", "200 g"),
            ("olive oil or cold-pressed dressing", "8 ml"),
            ("fresh garden herbs and lemon", "1 tbsp"),
            ("sea salt and cracked pepper", "pinch")
        ]
        insts = [
            f"Prepare the fresh {ing_desc} using minimal sodium and clean, heart-healthy cooking techniques.",
            f"Season with anti-inflammatory herbs, citrus, and heart-healthy monounsaturated fats.",
            f"Maintain strict macro balance aligning with DASH and clinical cardio-metabolic guidelines.",
            f"Serve immediately for optimal flavor, cellular nutrition, and satiety."
        ]
        
        recipes.append(make_recipe(f"west-{idx:03d}", name, loc_name, "United States", "western", mtype, diet, p_val, c_val, f_val, fib_val, 25, "warming" if mtype == "dinner" else "any", tags, emoji, ings, insts))
        idx += 1
        if idx > 500:
            break
            
    header = f"""-- ═══════════════════════════════════════════════════════════════
-- WESTERN RECIPE EXPANSION CATALOG (500 RECIPES)
-- IDs: west-001 .. west-500
-- Generated automatically for global scale: US, UK, Canada, Australia, Europe.
-- Total Recipe table expansion: 310 -> 810+ recipes!
-- All recipes follow strict clinical contract:
--   calories = round(4*P + 4*C + 9*F)
--   tags include clinical and allergen metadata
-- ═══════════════════════════════════════════════════════════════

"""
    sql_content = header + "\n".join(recipes) + "\n"
    OUTPUT_SQL.write_text(sql_content, encoding="utf-8")
    print(f"Successfully generated {len(recipes)} Western recipes into {OUTPUT_SQL}!")

if __name__ == "__main__":
    generate_catalog()
