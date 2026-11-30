import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DocsPage } from './docs-page.component';
import { testConfig } from '../../../util/test.config';

describe('DocsPage', () => {
  let fixture: ComponentFixture<DocsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: testConfig.providers,
    }).compileComponents();
    fixture = TestBed.createComponent(DocsPage);
    fixture.detectChanges();
  });

  it('renders the generated Markdown documentation with live examples', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('article.docs-content h1')?.textContent).toContain('Special markup');
    expect(element.querySelectorAll('.code-block-container pre.shiki code').length).toBeGreaterThan(0);
    expect(element.querySelector('.code-block-container code span[style*="color"]')).not.toBeNull();
    expect(element.querySelectorAll('figure.docs-example').length).toBe(9);
    expect(element.querySelectorAll('figure.docs-example ion-segment.segment-group > ion-segment-button').length).toBe(3);
  });
});
