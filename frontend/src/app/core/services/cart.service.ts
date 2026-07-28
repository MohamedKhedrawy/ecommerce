import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';
import { Product } from './product.service';

export interface CartItem {
  product: Product;
  quantity: number;
}

const CART_STORAGE_KEY = 'shopease_cart';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartItems: CartItem[] = [];
  private cartSubject = new BehaviorSubject<CartItem[]>([]);

  cart$ = this.cartSubject.asObservable();

  /** Total number of units across all items */
  cartCount$ = this.cart$.pipe(
    map(items => items.reduce((sum, item) => sum + item.quantity, 0))
  );

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(CART_STORAGE_KEY);
      if (stored) {
        this.cartItems = JSON.parse(stored);
        this.cartSubject.next([...this.cartItems]);
      }
    } catch {
      this.cartItems = [];
    }
  }

  private saveToStorage(): void {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.cartItems));
  }

  private emit(): void {
    this.cartSubject.next([...this.cartItems]);
    this.saveToStorage();
  }

  addToCart(product: Product): { success: boolean; message?: string } {
    const existing = this.cartItems.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stockQuantity) {
        return { success: false, message: `Cannot add more. Only ${product.stockQuantity} in stock.` };
      }
      existing.quantity++;
    } else {
      if (product.stockQuantity <= 0) {
        return { success: false, message: `Product "${product.name}" is out of stock.` };
      }
      this.cartItems.push({ product, quantity: 1 });
    }
    this.emit();
    return { success: true };
  }

  removeFromCart(productId: number): void {
    this.cartItems = this.cartItems.filter(item => item.product.id !== productId);
    this.emit();
  }

  updateQuantity(productId: number, quantity: number): { success: boolean; message?: string } {
    const item = this.cartItems.find(i => i.product.id === productId);
    if (item) {
      if (quantity > item.product.stockQuantity) {
        return { success: false, message: `Cannot increase quantity. Only ${item.product.stockQuantity} in stock.` };
      }
      item.quantity = Math.max(1, quantity);
      this.emit();
      return { success: true };
    }
    return { success: false, message: 'Item not found in cart.' };
  }

  clearCart(): void {
    this.cartItems = [];
    this.emit();
  }

  getCartItems(): CartItem[] {
    return [...this.cartItems];
  }
}
