import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { HelloResponseDto } from '@boilerplate/shared-types';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class HelloApi {
  private readonly http = inject(HttpClient);

  getHello(name?: string) {
    return this.http.get<HelloResponseDto>(`${environment.apiUrl}/api/hello`, {
      params: name ? { name } : {},
    });
  }
}
