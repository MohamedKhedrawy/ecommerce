import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService, CartItem } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent implements OnInit {
  cartItems: CartItem[] = [];
  totalPrice = 0;
  isSubmitting = false;
  orderPlaced = false;
  errorMessage = '';

  shippingForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private router: Router
  ) {
    this.shippingForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      address: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  ngOnInit() {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }

    this.cartService.cart$.subscribe(items => {
      this.cartItems = items;
      this.totalPrice = items.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
    });
  }

  get f() { return this.shippingForm.controls; }

  placeOrder() {
    this.shippingForm.markAllAsTouched();
    if (this.shippingForm.invalid) return;

    const token = this.authService.getToken();
    if (!token) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'Your cart is empty. Add items before placing an order.';
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';

    const orderRequest = {
      items: this.cartItems.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
      }))
    };

    this.orderService.placeOrder(orderRequest, token).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.orderPlaced = true;
        this.cartService.clearCart();
        // Redirect to profile after a short delay so the user sees the success state
        setTimeout(() => this.router.navigate(['/profile']), 3000);
      },
      error: (err) => {
        this.isSubmitting = false;
        console.error('Order error', err);
        this.errorMessage = err?.error?.message || 'Failed to place order. Please try again.';
      }
    });
  }
}
