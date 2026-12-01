-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Sep 13, 2026 at 03:59 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_hiking_system1`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`id`, `username`, `password_hash`) VALUES
(1, 'admin', 'admin123');

-- --------------------------------------------------------

--
-- Table structure for table `geotags`
--

CREATE TABLE `geotags` (
  `geotag_id` int(11) NOT NULL,
  `name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `image_path` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `geotag_images`
--

CREATE TABLE `geotag_images` (
  `image_id` int(11) NOT NULL,
  `geotag_id` int(11) NOT NULL,
  `image_path` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `hike_joins`
--

CREATE TABLE `hike_joins` (
  `id` int(11) NOT NULL,
  `joiner_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `status` enum('pending','accepted','rejected') DEFAULT 'pending',
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `hike_joins`
--

INSERT INTO `hike_joins` (`id`, `joiner_id`, `user_id`, `status`, `joined_at`) VALUES
(2, 1, 13, 'pending', '2026-08-25 16:05:00'),
(3, 2, 12, 'accepted', '2026-08-25 16:07:28'),
(4, 1, 14, 'pending', '2026-08-26 02:58:36');

-- --------------------------------------------------------

--
-- Table structure for table `hiking_preferences`
--

CREATE TABLE `hiking_preferences` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `preferred_distance` varchar(50) DEFAULT NULL,
  `preferred_time` varchar(50) DEFAULT NULL,
  `preferred_difficulty` varchar(50) DEFAULT NULL,
  `preferred_attraction` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `hiking_preferences`
--

INSERT INTO `hiking_preferences` (`id`, `user_id`, `preferred_distance`, `preferred_time`, `preferred_difficulty`, `preferred_attraction`, `created_at`, `updated_at`) VALUES
(5, 12, 'Long (Over 10 km)', 'Over 3 hours', 'Difficult', 'Rivers', '2026-08-25 14:30:20', '2026-08-25 15:27:02'),
(9, 13, 'Short (Under 5 km)', 'Under 1 hour', 'Easy', 'Waterfall', '2026-08-25 16:03:52', '2026-08-25 16:03:52'),
(10, 14, 'Long (Over 10 km)', '1-3 hours', 'Difficult', 'Viewpoints,Waterfall', '2026-08-26 02:55:22', '2026-08-26 02:55:22'),
(11, 15, 'Medium (5-10 km)', '1-3 hours', 'Moderate', 'Waterfall', '2026-08-26 05:28:39', '2026-08-26 05:28:39'),
(12, 16, 'Short (Under 5 km)', '1-3 hours', 'Moderate', 'Summit View', '2026-09-01 14:41:14', '2026-09-01 14:41:14'),
(13, 17, 'Medium (5-10 km)', '1-3 hours', 'Moderate', 'Summit View,Mountains', '2026-09-11 14:14:38', '2026-09-11 14:14:38');

-- --------------------------------------------------------

--
-- Table structure for table `joined_hikes`
--

CREATE TABLE `joined_hikes` (
  `id` int(11) NOT NULL,
  `joiner_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `joiner`
--

CREATE TABLE `joiner` (
  `joiner_id` int(11) NOT NULL,
  `organizer_id` int(11) NOT NULL DEFAULT 0,
  `trail_id` int(11) DEFAULT NULL,
  `user_id` int(11) NOT NULL,
  `hike_name` varchar(100) NOT NULL,
  `schedule_date` date NOT NULL,
  `meeting_location` varchar(255) DEFAULT NULL,
  `starting_point` varchar(255) DEFAULT NULL,
  `end_point` varchar(255) DEFAULT NULL,
  `group_size` int(11) NOT NULL,
  `items` text DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `joiner`
--

INSERT INTO `joiner` (`joiner_id`, `organizer_id`, `trail_id`, `user_id`, `hike_name`, `schedule_date`, `meeting_location`, `starting_point`, `end_point`, `group_size`, `items`, `notes`, `created_at`) VALUES
(1, 0, NULL, 1, 'Lambunao', '2026-04-21', 'Corner', NULL, NULL, 12, 'Redhorse', 'Ag pitsil', '2026-04-13 15:09:09'),
(2, 13, NULL, 13, 'Montillano', '2026-09-11', 'Corner Lambunao', NULL, NULL, 15, 'Bag', 'msbsjs', '2026-08-25 16:05:44'),
(3, 17, 1, 17, 'Napulak', '2026-09-24', 'lbunao', 'javie', 'jwbsjsi', 14, 'bjvj', 'vjbjk', '2026-09-11 15:26:43');

-- --------------------------------------------------------

--
-- Table structure for table `join_requests`
--

CREATE TABLE `join_requests` (
  `id` int(11) NOT NULL,
  `joiner_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `joined_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tour_guide`
--

CREATE TABLE `tour_guide` (
  `guide_id` int(11) NOT NULL,
  `name` varchar(150) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `contact_no` varchar(20) DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `trail`
--

CREATE TABLE `trail` (
  `trail_id` int(11) NOT NULL,
  `trail_name` varchar(100) NOT NULL,
  `location` varchar(255) DEFAULT NULL,
  `difficulty` varchar(20) DEFAULT NULL,
  `terrain` varchar(150) DEFAULT NULL,
  `estimated_time` varchar(50) DEFAULT NULL,
  `distance` varchar(50) DEFAULT NULL,
  `attraction` text DEFAULT NULL,
  `safety_hazards` text DEFAULT NULL,
  `description` text DEFAULT NULL,
  `gpx_path` varchar(255) DEFAULT NULL,
  `image_path` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `trail`
--

INSERT INTO `trail` (`trail_id`, `trail_name`, `location`, `difficulty`, `terrain`, `estimated_time`, `distance`, `attraction`, `safety_hazards`, `description`, `gpx_path`, `image_path`, `created_at`) VALUES
(1, 'road', NULL, 'easy', NULL, '4 hours', NULL, 'hjgfnmf', 'mhvmfm', NULL, 'trail_1776107816_69dd41283ed7e.gpx', NULL, '2026-09-13 13:12:36'),
(2, 'Inas Trail', 'Lambunao', 'Moderate', 'rocky', '4 hours', '5.3 km', 'waterfall', 'rocky', 'imong mama 123', 'trail_1789305941_9acf1956a5a0.gpx', 'trailimg_1789305941_0fc864dceb93.jpg', '2026-09-13 13:25:41');

-- --------------------------------------------------------

--
-- Table structure for table `trail_images`
--

CREATE TABLE `trail_images` (
  `image_id` int(11) NOT NULL,
  `trail_id` int(11) NOT NULL,
  `image_path` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user`
--

CREATE TABLE `user` (
  `user_id` int(11) NOT NULL,
  `firstname` varchar(100) NOT NULL,
  `middlename` varchar(100) DEFAULT NULL,
  `lastname` varchar(100) NOT NULL,
  `age` int(11) NOT NULL,
  `address` text DEFAULT NULL,
  `gender` enum('Male','Female','Other') DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `contact_no` varchar(20) DEFAULT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `organizer_status` enum('pending','verified','rejected') DEFAULT NULL,
  `organizer_requested_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user`
--

INSERT INTO `user` (`user_id`, `firstname`, `middlename`, `lastname`, `age`, `address`, `gender`, `email`, `contact_no`, `username`, `password`, `organizer_status`, `organizer_requested_at`, `created_at`) VALUES
(1, 'Merwin', 'Posos', 'Pineda', 22, 'Badiangan', 'Male', 'merwin@gmail.com', '092638723542345', 'Merwin', '123456', NULL, NULL, '2026-04-13 15:07:28'),
(12, 'nak', 'mak', 'mak', 21, 'majah', 'Female', 'mak@gmail.com', '84646', 'mak', '123456', NULL, NULL, '2026-08-25 14:30:10'),
(13, 'lak', 'lak', 'lak', 21, 'maksbsh', 'Male', 'lak@gmail.com', '046645', 'lak', '123456', NULL, NULL, '2026-08-25 16:03:41'),
(14, 'jasper', '', 'laruscain', 28, 'lambunao', 'Male', 'jasperallenangelo.lavente@gmail.com', '0999999', 'Jas', 'Jas.Lav28', NULL, NULL, '2026-08-26 02:54:54'),
(15, 'jak', 'jak', 'jak', 21, 'mabahdg', 'Female', 'jak@gmail.com', '09464854', 'jak', '123456', NULL, NULL, '2026-08-26 05:28:28'),
(16, 'pak', 'pak', 'pak', 21, 'maksbdhi', 'Female', 'pak@gmail.com', '94643846', 'pak', '123456', NULL, NULL, '2026-09-01 14:40:55'),
(17, 'john', 'P', 'lomano', 54, 'manshdub', 'Male', 'john@gmail.com', '0643464313', 'john', '123456', NULL, NULL, '2026-09-11 14:14:27');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `geotags`
--
ALTER TABLE `geotags`
  ADD PRIMARY KEY (`geotag_id`);

--
-- Indexes for table `geotag_images`
--
ALTER TABLE `geotag_images`
  ADD PRIMARY KEY (`image_id`),
  ADD KEY `geotag_id` (`geotag_id`);

--
-- Indexes for table `hike_joins`
--
ALTER TABLE `hike_joins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_joiner_user` (`joiner_id`,`user_id`),
  ADD KEY `idx_joiner_status` (`joiner_id`,`status`),
  ADD KEY `idx_hike_joins_user` (`user_id`);

--
-- Indexes for table `hiking_preferences`
--
ALTER TABLE `hiking_preferences`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_preferences` (`user_id`);

--
-- Indexes for table `joined_hikes`
--
ALTER TABLE `joined_hikes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_joined` (`joiner_id`,`user_id`),
  ADD KEY `joiner_id` (`joiner_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `joiner`
--
ALTER TABLE `joiner`
  ADD PRIMARY KEY (`joiner_id`),
  ADD KEY `idx_joiner_user` (`user_id`),
  ADD KEY `idx_organizer` (`organizer_id`),
  ADD KEY `idx_joiner_trail` (`trail_id`);

--
-- Indexes for table `join_requests`
--
ALTER TABLE `join_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_request` (`joiner_id`,`user_id`),
  ADD KEY `joiner_id` (`joiner_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `tour_guide`
--
ALTER TABLE `tour_guide`
  ADD PRIMARY KEY (`guide_id`);

--
-- Indexes for table `trail`
--
ALTER TABLE `trail`
  ADD PRIMARY KEY (`trail_id`);

--
-- Indexes for table `trail_images`
--
ALTER TABLE `trail_images`
  ADD PRIMARY KEY (`image_id`),
  ADD KEY `trail_id` (`trail_id`);

--
-- Indexes for table `user`
--
ALTER TABLE `user`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `geotags`
--
ALTER TABLE `geotags`
  MODIFY `geotag_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `geotag_images`
--
ALTER TABLE `geotag_images`
  MODIFY `image_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `hike_joins`
--
ALTER TABLE `hike_joins`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `hiking_preferences`
--
ALTER TABLE `hiking_preferences`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `joiner`
--
ALTER TABLE `joiner`
  MODIFY `joiner_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `tour_guide`
--
ALTER TABLE `tour_guide`
  MODIFY `guide_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `trail`
--
ALTER TABLE `trail`
  MODIFY `trail_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `trail_images`
--
ALTER TABLE `trail_images`
  MODIFY `image_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `user`
--
ALTER TABLE `user`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `geotag_images`
--
ALTER TABLE `geotag_images`
  ADD CONSTRAINT `geotag_images_ibfk_1` FOREIGN KEY (`geotag_id`) REFERENCES `geotags` (`geotag_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `hike_joins`
--
ALTER TABLE `hike_joins`
  ADD CONSTRAINT `hike_joins_ibfk_1` FOREIGN KEY (`joiner_id`) REFERENCES `joiner` (`joiner_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `hike_joins_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `hiking_preferences`
--
ALTER TABLE `hiking_preferences`
  ADD CONSTRAINT `fk_hp_user` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `joiner`
--
ALTER TABLE `joiner`
  ADD CONSTRAINT `fk_joiner_trail` FOREIGN KEY (`trail_id`) REFERENCES `trail` (`trail_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `joiner_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `trail_images`
--
ALTER TABLE `trail_images`
  ADD CONSTRAINT `trail_images_ibfk_1` FOREIGN KEY (`trail_id`) REFERENCES `trail` (`trail_id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
