import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, ProductService } from '../../core/services/product.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

// Curated Unsplash images per category
const CATEGORY_IMAGES: Record<string, string> = {
  'Electronics':  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80',
  'Clothing':     'https://images.unsplash.com/photo-1523381294911-8d3cead13475?auto=format&fit=crop&w=400&q=80',
  'Books':        'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=400&q=80',
  'Home':         'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=400&q=80',
  'default':      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80',
};

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css'
})
export class ProductsComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  isLoading = true;
  error = '';

  // Pagination & Filtering state
  currentPage = 0;
  pageSize = 10;
  totalPages = 0;
  searchQuery = '';
  category = '';
  minPrice: number | undefined;
  maxPrice: number | undefined;

  private searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;

  categories = ['', 'Electronics', 'Clothing', 'Books', 'Home'];

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private toastService: ToastService
  ) {}

  ngOnInit() {
    this.loadProducts();

    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe((query) => {
      this.searchQuery = query;
      this.currentPage = 0;
      this.loadProducts();
    });
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  loadProducts() {
    this.isLoading = true;
    this.error = '';

    const cat = this.category === '' ? undefined : this.category;

    this.productService.getAllProducts(
      this.currentPage,
      this.pageSize,
      this.searchQuery,
      cat,
      this.minPrice,
      this.maxPrice
    ).subscribe({
      next: (data) => {
        this.products = data.content;
        this.totalPages = data.totalPages;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching products:', err);
        this.error = 'Failed to load products. Please check your connection.';
        this.isLoading = false;
      }
    });
  }

  onSearchChange(event: any) {
    this.searchSubject.next(event.target.value);
  }

  selectCategory(cat: string) {
    this.category = cat;
    this.currentPage = 0;
    this.loadProducts();
  }

  applyFilters() {
    this.currentPage = 0;
    this.loadProducts();
  }

  clearFilters() {
    this.category = '';
    this.minPrice = undefined;
    this.maxPrice = undefined;
    this.searchQuery = '';
    const searchInput = document.getElementById('searchInput') as HTMLInputElement;
    if (searchInput) searchInput.value = '';
    this.currentPage = 0;
    this.loadProducts();
  }

  nextPage() {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
      this.loadProducts();
    }
  }

  previousPage() {
    if (this.currentPage > 0) {
      this.currentPage--;
      this.loadProducts();
    }
  }

  addToCart(product: Product) {
    const result = this.cartService.addToCart(product);
    if (result.success) {
      this.toastService.show(`"${product.name}" added to cart`, 'success');
    } else {
      this.toastService.show(result.message || 'Cannot add to cart', 'error');
    }
  }

  /**
   * Returns a curated Unsplash image URL based on the product's category.
   * Different products in the same category get slight variety via product id offset.
   */
  getCategoryImage(product: Product): string {
    const base = CATEGORY_IMAGES[product.category ?? ''] ?? CATEGORY_IMAGES['default'];
    // Use a consistent but varied seed by changing only the width param
    const widths = [400, 420, 380, 410, 390];
    const seed = product.id % widths.length;
    return base.replace('w=400', `w=${widths[seed]}`);
  }

  scrollToProducts(event: Event) {
    event.preventDefault();
    const element = document.getElementById('products-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
