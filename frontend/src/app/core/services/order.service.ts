import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface OrderItemRequest {
  productId: number;
  quantity: number;
}

export interface OrderRequest {
  items: OrderItemRequest[];
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = 'http://localhost:8080/api/orders';

  constructor(private http: HttpClient) { }

  placeOrder(request: OrderRequest, token: string): Observable<any> {
    return this.http.post(this.apiUrl, request, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  getMyOrders(token: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/my`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }
}
