// The Chrome extension (apps/webextension, MV3 build), offline: every service
// answers from tests/e2e-shared/scenarios/istrust.org.json. Chromium also
// covers Edge. The cases are shared with Firefox (tests/e2e-shared).
import { define_extension_tests } from "e2e-shared/extension-tests";
import { extension_test } from "../fixtures/test";

define_extension_tests(extension_test);
