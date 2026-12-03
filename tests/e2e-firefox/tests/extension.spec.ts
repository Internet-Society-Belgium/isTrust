// The Firefox extension (apps/webextension, MV2 build), offline: every service
// answers from tests/e2e-shared/scenarios/istrust.org.json. The cases are
// shared with Chrome (tests/e2e-shared).
import { define_extension_tests } from "e2e-shared/extension-tests";
import { test } from "../fixtures/test";

define_extension_tests(test);
