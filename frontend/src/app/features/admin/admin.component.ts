import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService, Product } from '../../core/services/product.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {
  products: Product[] = [];
  isLoading = true;
  error = '';

  // Form state
  showAddForm = false;
  isSaving = false;
  newProduct: Partial<Product> = {
    name: '',
    description: '',
    price: 0,
    stockQuantity: 10,
    category: 'Electronics'
  };

  categories = ['Electronics', 'Clothing', 'Books', 'Home'];

  constructor(
    private productService: ProductService,
    private toastService: ToastService
  ) {}

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.isLoading = true;
    this.productService.getAllProducts(0, 100).subscribe({ // fetch larger limit for admin view
      next: (data) => {
        this.products = data.content;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching products:', err);
        this.error = 'Failed to load products. Are you logged in as Admin?';
        this.isLoading = false;
      }
    });
  }

  toggleAddForm() {
    this.showAddForm = !this.showAddForm;
    if (this.showAddForm) {
      this.resetForm();
    }
  }

  resetForm() {
    this.newProduct = {
      name: '',
      description: '',
      price: 0,
      stockQuantity: 10,
      category: 'Electronics'
    };
  }

  addProduct() {
    if (!this.newProduct.name || !this.newProduct.price || this.newProduct.price <= 0) {
      this.toastService.show('Please fill in all required fields with valid values.', 'error');
      return;
    }

    const token = localStorage.getItem('auth_token');
    if (!token) {
      this.toastService.show('Authorization required. Please log in again.', 'error');
      return;
    }

    this.isSaving = true;
    this.productService.createProduct(this.newProduct, token).subscribe({
      next: (res) => {
        this.toastService.show(`Product "${res.name}" added successfully!`, 'success');
        this.isSaving = false;
        this.showAddForm = false;
        this.loadProducts(); // Refresh list
      },
      error: (err) => {
        console.error('Error creating product:', err);
        this.toastService.show('Failed to add product. Ensure you have Admin rights.', 'error');
        this.isSaving = false;
      }
    });
  }

  deleteProduct(id: number) {
    // Custom dialog approach instead of native confirm
    const token = localStorage.getItem('auth_token');
    if (!token) {
      this.toastService.show('Admin authorization required.', 'error');
      return;
    }

    if (confirm('Are you sure you want to delete this product?')) {
      this.productService.deleteProduct(id, token).subscribe({
        next: () => {
          this.toastService.show('Product deleted successfully', 'success');
          this.loadProducts(); // Refresh list
        },
        error: (err) => {
          console.error('Error deleting product', err);
          const message = err.error?.message || 'Failed to delete product. Ensure you have Admin privileges.';
          this.toastService.show(message, 'error');
        }
      });
    }
  }
}
