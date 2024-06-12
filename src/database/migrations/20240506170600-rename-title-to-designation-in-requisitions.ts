'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface:any, Sequelize:any) {
        // Rename title column to designation in Requisitions
        await queryInterface.renameColumn('Requisitions', 'title', 'designation');
      },

  async down (queryInterface:any, Sequelize:any) {
      // Revert the column rename to title in Requisitions
      await queryInterface.renameColumn('Requisitions', 'designation', 'title');
  }
};


// -----+-------------------------------
//   2 | n.priyajit@stovl.io                  | Priyajit Nayak       | FINANCE        | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   3 | ganesh.behera@eximietas.design       | Ganesh Behera        | BU_OWNER       | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   4 | rhitam.bhattacharya@eximietas.design | Rhitam Bhattacharyya | HEAD_HR        | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   5 | rhitam.bhattacharya@stovl.io         | Rhitam Bhattacharyya | PANELIST       | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   6 | bibhuti.chakra@eximietas.design      | Bibhuti Chakra       | HIRING_MANAGER | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   7 | debasis.das@eximietas.design         | Debasis Das          | HIRING_MANAGER | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   8 | bibhuti.chakra@stovl.io              | Bibhuti Chakra       | HR_RECRUITER   | t           | {}    | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00
//   1 | goutam.mohapatra@eximietas.design    | Priyajit Nayak       | BU_OWNER       | t           |       | 2024-04-03 00:53:14.826529+00 | 2024-04-03 00:53:14.826529+00