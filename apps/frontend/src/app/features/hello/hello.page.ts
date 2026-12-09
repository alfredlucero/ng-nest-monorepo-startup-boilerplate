import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { HelloResponseDto } from '@boilerplate/shared-types';
import { environment } from '../../../environments/environment';
import { HelloApi } from './hello.api';

@Component({
  selector: 'app-hello-page',
  imports: [FormsModule],
  templateUrl: './hello.page.html',
  styleUrl: './hello.page.css',
})
export class HelloPage {
  private readonly api = inject(HelloApi);

  protected readonly env = environment;
  protected readonly name = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly result = signal<HelloResponseDto | null>(null);

  constructor() {
    this.sayHello();
  }

  protected sayHello(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getHello(this.name()).subscribe({
      next: (res) => {
        this.result.set(res);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(`Could not reach the API at ${this.env.apiUrl}`);
        this.loading.set(false);
      },
    });
  }
}
