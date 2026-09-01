#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

static std::vector<std::string> splitMembers(const std::string& raw) {
  std::vector<std::string> members;
  std::stringstream stream(raw);
  std::string item;

  while (std::getline(stream, item, ',')) {
    if (!item.empty()) {
      members.push_back(item);
    }
  }

  return members;
}

int main(int argc, char* argv[]) {
  if (argc != 3) {
    return 1;
  }

  long long totalCents = std::atoll(argv[1]);
  std::vector<std::string> members = splitMembers(argv[2]);

  if (totalCents <= 0 || members.empty()) {
    return 1;
  }

  long long baseShare = totalCents / static_cast<long long>(members.size());
  long long remainder = totalCents % static_cast<long long>(members.size());

  for (const std::string& member : members) {
    long long share = baseShare;
    if (remainder > 0) {
      share += 1;
      remainder -= 1;
    }

    std::cout << member << ":" << share << "\n";
  }

  return 0;
}
