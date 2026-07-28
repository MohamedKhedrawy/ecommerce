import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrderService } from '../../core/services/order.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  orders: any[] = [];
  isLoading = true;
  error = '';

  constructor(private orderService: OrderService) {}

  ngOnInit() {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      this.error = 'You must be logged in to view your profile.';
      this.isLoading = false;
      return;
    }

    this.orderService.getMyOrders(token).subscribe({
      next: (data) => {
        this.orders = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching orders:', err);
        this.error = 'Failed to load order history.';
        this.isLoading = false;
      }
    });
  }
}
