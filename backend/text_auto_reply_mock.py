import unittest
from unittest.mock import MagicMock, patch
import sys
import os

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from redmine_service import RedmineService

class TestAutoReply(unittest.TestCase):
    @patch('redmine_service.Redmine')
    @patch('os.getenv')
    def test_bump_ticket(self, mock_getenv, mock_redmine_class):
        # Setup mocks
        mock_getenv.return_value = "fake_key_or_url"
        mock_redmine_instance = MagicMock()
        mock_redmine_class.return_value = mock_redmine_instance
        
        mock_issue = MagicMock()
        mock_redmine_instance.issue.get.return_value = mock_issue
        
        # Initialize service
        service = RedmineService()
        
        # Call bump_ticket
        result = service.bump_ticket(123)
        
        # Verify interactions
        mock_redmine_instance.issue.get.assert_called_with(123)
        self.assertIn("(Auto Reply)", mock_issue.notes)
        mock_issue.save.assert_called_once()
        self.assertTrue(result)
        print("Backend auto-reply logic verified successfully.")

if __name__ == '__main__':
    unittest.main()
