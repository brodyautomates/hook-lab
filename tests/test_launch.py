import unittest

from hooklab.writing import candidates, clean_brief, review


class Lines(unittest.TestCase):
    def test_do_not_lowercase_pronoun(self):
        b = clean_brief(
            {
                "idea": "How do you cut a clip?",
                "viewer": "Editors",
                "payoff": "I cut my video quickly.",
            }
        )
        self.assertIn(
            "Editors, I cut my video quickly.",
            [c["line"] for c in candidates(b, [], {})],
        )

    def test_no_invented_numbers_in_local_drafts(self):
        b = clean_brief(
            {
                "idea": "video editing",
                "viewer": "Editors",
                "payoff": "The edit took ten minutes.",
            }
        )
        self.assertTrue(
            all(not any(x.isdigit() for x in d["line"]) for d in candidates(b, [], {}))
        )

    def test_number_match_must_be_paired(self):
        b = clean_brief(
            {
                "idea": "results",
                "payoff": "Real comparison",
                "proof": "20 likes and 15 views",
            }
        )
        self.assertTrue(review("I got 20 views.", b, [])["blocked"])

    def test_number_with_unit_is_not_dropped(self):
        b = clean_brief(
            {
                "idea": "results",
                "payoff": "Real comparison",
                "proof": "I checked 20 views.",
            }
        )
        self.assertFalse(review("I got 20 views.", b, [])["blocked"])
