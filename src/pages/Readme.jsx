import source from '../../content/readme.md?raw';
import { LINKS } from '../config.js';
import Doc from './Doc.jsx';

export default function Readme() {
  return (
    <Doc
      source={source}
      nav="ReadMe"
      kicker="Installation guide"
      bg="img/readme.webp"
      hints={[{ key: 'F', label: 'FAQs', href: LINKS.faq }]}
    />
  );
}
