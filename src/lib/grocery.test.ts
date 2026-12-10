import { describe, expect, it } from 'vitest';
import { buildGroceries, guessAisle, itemKey, parseIngredient, quickItem } from './grocery';
import type { PlannedMeal, Recipe } from '@/db/types';

const recipe = (id: string, ingredients: string[], servings = 4): Recipe => ({ id, name: id, servings, minutes: 30, ingredients: ingredients.join('\n'), steps: '', tags: [], link: '', createdAt: 0 });
const meal = (recipeId: string, servings = 4): PlannedMeal => ({ id: `${recipeId}-${Math.random()}`, date: '2027-01-04', slot: 'dinner', recipeId, text: '', servings, createdAt: 0 });

describe('parseIngredient', () => {
  it('reads amounts, units and names', () => {
    expect(parseIngredient('2 cups rice')).toMatchObject({ qty: 2, unit: 'cup', name: 'rice' });
    expect(parseIngredient('1 1/2 tbsp olive oil')).toMatchObject({ qty: 1.5, unit: 'tbsp', name: 'olive oil' });
    expect(parseIngredient('½ lemon')).toMatchObject({ qty: 0.5, unit: '', name: 'lemon' });
    expect(parseIngredient('500g chicken thighs, diced')).toMatchObject({ qty: 500, unit: 'g', name: 'chicken thighs' });
    expect(parseIngredient('3 cloves of garlic')).toMatchObject({ qty: 3, unit: 'clove', name: 'garlic' });
    expect(parseIngredient('2-3 carrots')).toMatchObject({ qty: 3, name: 'carrots' });
    expect(parseIngredient('Salt and pepper')).toMatchObject({ qty: null, name: 'Salt and pepper' });
    expect(parseIngredient('1 large onion (chopped)')).toMatchObject({ qty: 1, unit: '', name: 'large onion' });
  });
});

describe('itemKey', () => {
  it('merges plurals', () => {
    expect(itemKey('Tomatoes')).toBe(itemKey('tomato'));
    expect(itemKey('berries')).toBe('berry');
    expect(itemKey('Eggs')).toBe('egg');
    expect(itemKey('hummus')).toBe('hummus');
  });
});

describe('guessAisle', () => {
  it('finds common aisles', () => {
    expect(guessAisle('onions')).toBe('Fruit & veg');
    expect(guessAisle('chicken thighs')).toBe('Meat & fish');
    expect(guessAisle('Greek yogurt')).toBe('Dairy & eggs');
    expect(guessAisle('olive oil')).toBe('Spices & oils');
    expect(guessAisle('basmati rice')).toBe('Pantry');
    expect(guessAisle('frozen peas')).toBe('Frozen');
    expect(guessAisle('mystery thing')).toBe('Other');
    expect(guessAisle('berries')).toBe('Fruit & veg');
    expect(guessAisle('peppers')).toBe('Fruit & veg');
    expect(guessAisle('chopped tomatoes')).toBe('Pantry');
    expect(guessAisle('chicken stock')).toBe('Pantry');
    expect(guessAisle('Salt and pepper')).toBe('Spices & oils');
  });
});

describe('buildGroceries', () => {
  it('merges the same item from several meals and scales servings', () => {
    const a = recipe('Curry', ['2 onions', '400 g chickpeas', '1 tbsp oil', 'Salt']);
    const b = recipe('Soup', ['1 onion', '1 kg potatoes', '2 tsp oil'], 2);
    const list = buildGroceries([meal('Curry'), meal('Soup', 4)], [a, b]);
    const get = (n: string) => list.find((l) => l.key === itemKey(n))!;
    expect(get('onion').amount).toBe('4');
    expect(get('onion').from).toEqual(['Curry', 'Soup']);
    expect(get('potato').amount).toBe('2 kg');
    expect(get('oil').amount).toBe('35 ml');
    expect(get('salt').amount).toBe('');
    expect(get('chickpea').amount).toBe('400 g');
  });
  it('keeps one unit when all match, and uses overrides', () => {
    const a = recipe('A', ['1 cup milk']);
    const list = buildGroceries([meal('A'), meal('A', 2)], [a], { milk: 'Drinks' });
    expect(list[0]).toMatchObject({ amount: '1½ cups', aisle: 'Drinks' });
  });
  it('ignores meals with no recipe', () => {
    expect(buildGroceries([{ ...meal('x'), recipeId: null, text: 'Pizza out' }], [])).toEqual([]);
  });
});

describe('quickItem', () => {
  it('splits amount from name', () => {
    expect(quickItem('2 milk')).toEqual({ name: 'Milk', amount: '2' });
    expect(quickItem('bread')).toEqual({ name: 'bread', amount: '' });
    expect(quickItem('1 kg apples')).toEqual({ name: 'Apples', amount: '1 kg' });
  });
});
