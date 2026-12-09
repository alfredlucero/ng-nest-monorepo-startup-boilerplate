import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { HelloResponseDto } from '@boilerplate/shared-types';
import { environment } from '../../../environments/environment';
import { HelloPage } from './hello.page';

describe('HelloPage', () => {
  it('renders the greeting returned by the API', async () => {
    TestBed.configureTestingModule({
      imports: [HelloPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(HelloPage);
    const http = TestBed.inject(HttpTestingController);

    const body: HelloResponseDto = {
      message: 'Hello, world!',
      environment: 'local',
      version: 'dev',
      timestamp: new Date().toISOString(),
    };
    http.expectOne(`${environment.apiUrl}/api/hello`).flush(body);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="message"]')?.textContent).toContain(
      'Hello, world!',
    );
    http.verify();
  });
});
