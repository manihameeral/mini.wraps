import { useSyncExternalStore } from "react";
import { PRODUCTS, type Product } from "../data/products";
import { shopFetch } from "./shopApi";

export type CatalogProduct = Product & { stock?: number };

let catalog: CatalogProduct[] = PRODUCTS.filter((product) => !product.archived);
const listeners = new Set<() => void>();
let started = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function applyCatalog(result: Awaited<ReturnType<typeof shopFetch>>) {
  const products = result?.data.products;
  if (!result?.ok || !Array.isArray(products) || products.length === 0) return;
  catalog = (products as CatalogProduct[]).filter((product) => !product.archived);
  emit();
}

function loadCatalog() {
  if (started) return;
  started = true;
  void shopFetch("products").then(applyCatalog);
}

export function refreshCatalog() {
  started = true;
  void shopFetch("products").then(applyCatalog);
}

export function useCatalog() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      loadCatalog();
      return () => listeners.delete(listener);
    },
    () => catalog,
  );
}
