import { motion } from "motion/react";
import { useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, PageRow, Panel } from "@/components/Panel";
import { RecipePicture } from "@/components/RecipePicture";
import { useDataStore } from "@/data/stores/dataStore";
import { energyShares } from "@/domain/food";
import { formatEnergy } from "@/domain/nutrition";
import type { EnergyUnit, Id, Recipe } from "@/domain/types";
import styles from "./eat.module.css";
import { logRecipe } from "./service";
import { useRecipePhoto } from "./useRecipePhoto";

export function RecipesPage() {
  const { profile } = useShell();
  const recipes = useDataStore((state) => state.data.recipes).filter((recipe) => recipe.published);
  const [open, setOpen] = useState<Id | null>(null);
  if (!profile) return null;
  if (!recipes.length)
    return (
      <PageGrid>
        <Panel>
          <h2>No recipes yet</h2>
          <p>Recipes from your coaches will show here.</p>
        </Panel>
      </PageGrid>
    );
  return (
    <PageGrid>
      <PageRow className={styles.recipesTop ?? ""}>
        <InfoNote note="photos" />
      </PageRow>
      <PageRow>
        <ul className={layout.tiles} aria-label="Recipes">
          {recipes.map((recipe) => (
            <RecipeTile
              key={recipe.id}
              recipe={recipe}
              unit={profile.energyUnit}
              open={open === recipe.id}
              onToggle={() => {
                setOpen(open === recipe.id ? null : recipe.id);
              }}
            />
          ))}
        </ul>
      </PageRow>
    </PageGrid>
  );
}

function RecipeTile({
  recipe,
  unit,
  open,
  onToggle,
}: {
  recipe: Recipe;
  unit: EnergyUnit;
  open: boolean;
  onToggle: () => void;
}) {
  const photoUrl = useRecipePhoto(recipe);
  const { id, title, protein, carbs, fat } = recipe;
  const shares = energyShares(recipe);
  return (
    <li className={`${layout.tile} ${open ? styles.openTile : ""}`}>
      <div className={styles.picture}>
        <RecipePicture recipeId={id} title={title} photoUrl={photoUrl} />
      </div>
      <h2 className={styles.recipeName}>{title}</h2>
      <p className="muted">
        {recipe.minutes} {recipe.minutes === 1 ? "minute" : "minutes"}, serves {recipe.serves}
        {recipe.dietaryLabel && `. ${recipe.dietaryLabel}`}
      </p>
      <div className={styles.shares} aria-hidden="true">
        <i style={{ flexGrow: shares.protein }} />
        <i style={{ flexGrow: shares.carbs }} />
        <i style={{ flexGrow: shares.fat }} />
      </div>
      <p className="small">
        Protein {protein} g, carbs {carbs} g, fat {fat} g
      </p>
      {open && (
        <motion.div className={`${layout.box} ${styles.recipe}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div>
            <h3>Ingredients</h3>
            <ul>
              {recipe.ingredients.map((ingredient, index) => (
                <li key={index}>{ingredient}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Method</h3>
            <p>{recipe.method}</p>
            <p className="muted small">{recipe.source}, per serve.</p>
            <Button
              variant="primary"
              onClick={() => {
                const result = logRecipe(id, 1, "Snack");
                if (result.ok) showSuccess(`${title} logged`);
                else showError(result);
              }}
            >
              Log one serve
            </Button>
          </div>
        </motion.div>
      )}
      <div className={`${layout.between} ${styles.recipeBottom}`}>
        <strong>{formatEnergy(recipe.calories, unit)}</strong>
        <Button aria-expanded={open} aria-label={`${open ? "Close" : "Open"} ${title}`} onClick={onToggle}>
          {open ? "Close" : "Open"}
        </Button>
      </div>
    </li>
  );
}
